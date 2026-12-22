import { z } from 'zod';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

export const TirionResponseSchema = z.object({
  decision: z.enum(['AUTO_FIX', 'REVIEW_REQUIRED', 'HUMAN_APPROVAL', 'ESCALATE']),
  reasoning: z.string(),
  suggestedFix: z.string(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
  requiresHumanApproval: z.boolean()
});

export const tirionService = {
  async getRecommendation(issue) {
    try {
      const prompt = `Analyze this issue and recommend a maintenance decision: ${JSON.stringify(issue)}`;
      const { stdout } = await execFileAsync('tirion', ['--prompt', prompt], {
        env: { ...process.env, TIRION_RESTRICTED: 'true' },
        timeout: 10000
      });

      const match = stdout.match(/\{.*\}/s);
      if (!match) throw new Error('No JSON output found');

      const data = JSON.parse(match[0]);
      return TirionResponseSchema.parse(data);
    } catch (error) {
      return {
        decision: 'REVIEW_REQUIRED',
        reasoning: `AI analysis failed or timed out: ${error.message}`,
        suggestedFix: 'Manual review required',
        priority: 'MEDIUM',
        requiresHumanApproval: true
      };
    }
  }
};

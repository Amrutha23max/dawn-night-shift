export const riskPolicy = {
  isAutoFixable(issue) {
    if (issue.severity === 'BLOCKER' || issue.severity === 'CRITICAL') return false;
    const sensitiveComponents = ['auth', 'db', 'config', 'security', 'api'];
    if (sensitiveComponents.some(c => issue.component.includes(c))) return false;
    const allowedRules = ['REDUNDANT_CODE', 'UNUSED_VARIABLE', 'SIMPLIFY_EXPRESSION'];
    if (!allowedRules.includes(issue.rule)) return false;
    return true;
  },
  isCriticalComponent(component) {
    const criticalPatterns = [/auth/, /credential/, /secret/, /payment/, /migration/, /config/, /ci\/cd/, /security/, /login/];
    return criticalPatterns.some(pattern => pattern.test(component.toLowerCase()));
  },
  getDecision(issue) {
    if (this.isCriticalComponent(issue.component)) {
      return { decision: 'HUMAN_APPROVAL', requiresHumanApproval: 1 };
    }
    if (this.isAutoFixable(issue)) {
      return { decision: 'AUTO_FIX', requiresHumanApproval: 0 };
    }
    return { decision: 'REVIEW_REQUIRED', requiresHumanApproval: 1 };
  }
};

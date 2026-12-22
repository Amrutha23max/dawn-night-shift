import dotenv from 'dotenv';
dotenv.config();

const SONAR_HOST_URL = process.env.SONAR_HOST_URL;
const SONAR_TOKEN = process.env.SONAR_TOKEN;
const SONAR_PROJECT_KEY = process.env.SONAR_PROJECT_KEY;
const SONAR_ORGANIZATION = process.env.SONAR_ORGANIZATION;

const AUTH_HEADER = {
  'Authorization': 'Basic ' + Buffer.from(SONAR_TOKEN + ':').toString('base64'),
  'Accept': 'application/json'
};

async function fetchWithRetry(url, options = {}, retries = 3) {
  for (let i = 0; i < retries; i++) {
    try {
      const response = await fetch(url, options);
      if (response.status === 429) {
        const retryAfter = response.headers.get('Retry-After') || 2;
        await new Promise(r => setTimeout(r, retryAfter * 1000));
        continue;
      }
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      return await response.json();
    } catch (e) {
      if (i === retries - 1) throw e;
      await new Promise(r => setTimeout(r, 1000 * (i + 1)));
    }
  }
}

export const sonarService = {
  async getUnresolvedIssues() {
    const url = `${SONAR_HOST_URL}/api/issues/search?componentKeys=${SONAR_PROJECT_KEY}&statuses=OPEN,REOPENED,CONFIRMED`;
    return await fetchWithRetry(url, { headers: AUTH_HEADER });
  },

  async getQualityGateStatus() {
    const url = `${SONAR_HOST_URL}/api/qualitygates/project_status?projectKey=${SONAR_PROJECT_KEY}`;
    return await fetchWithRetry(url, { headers: AUTH_HEADER });
  },

  async getMetrics() {
    const url = `${SONAR_HOST_URL}/api/measures/component?component=${SONAR_PROJECT_KEY}&metricKeys=sqale_index,reliability_rating,security_rating,vulnerabilities,bugs`;
    return await fetchWithRetry(url, { headers: AUTH_HEADER });
  }
};

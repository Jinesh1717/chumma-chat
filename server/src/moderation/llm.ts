/**
 * Layer 5: Optional LLM Classifier
 * Enabled ONLY when MODERATION_LLM_ENABLED=true and Layers 1-4 are uncertain.
 * - Uses Anthropic Messages API with strict JSON schema output.
 * - 1.5s timeout via AbortController.
 * - Fail-closed for severity >= 2 uncertainty; fail-open (with logging) on low-risk timeout.
 * - Caches results in memory; NEVER sends emails or user IDs.
 */

export interface LlmModerationVerdict {
  category: 'safe' | 'sexual' | 'solicitation' | 'harassment' | 'contact';
  severity: 0 | 1 | 2 | 3;
  reason: string;
}

const llmCache = new Map<string, LlmModerationVerdict>();

export async function classifyWithLlm(
  normalizedWindow: string[],
  riskScore: number
): Promise<LlmModerationVerdict> {
  if (process.env.MODERATION_LLM_ENABLED !== 'true' || !process.env.ANTHROPIC_API_KEY) {
    return { category: 'safe', severity: 0, reason: 'LLM moderation disabled' };
  }

  const cacheKey = normalizedWindow.join(' | ').slice(-400);
  const cached = llmCache.get(cacheKey);
  if (cached) return cached;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 1500);

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-3-5-haiku-latest',
        max_tokens: 150,
        system:
          'You are a strict campus chat safety classifier. Respond ONLY with valid JSON matching: {"category":"safe"|"sexual"|"solicitation"|"harassment"|"contact","severity":0|1|2|3,"reason":"string"}. Never output markdown.',
        messages: [
          {
            role: 'user',
            content: `Classify these recent normalized anonymous messages:\n${normalizedWindow.map((m, i) => `${i + 1}. ${m}`).join('\n')}`,
          },
        ],
      }),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const payload = (await response.json()) as {
      content?: Array<{ type: string; text?: string }>;
    };
    const rawText = payload.content?.[0]?.text || '';
    const parsed = JSON.parse(rawText) as LlmModerationVerdict;

    if (
      parsed &&
      ['safe', 'sexual', 'solicitation', 'harassment', 'contact'].includes(parsed.category) &&
      typeof parsed.severity === 'number'
    ) {
      llmCache.set(cacheKey, parsed);
      return parsed;
    }

    throw new Error('Invalid LLM JSON schema');
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'unknown error';
    if (riskScore >= 2.0) {
      console.warn(`[moderation:llm] Fail-closed on elevated risk (${riskScore}): ${msg}`);
      return {
        category: 'solicitation',
        severity: 2,
        reason: 'Flagged by safety fallback during elevated risk.',
      };
    }
    console.warn(`[moderation:llm] Fail-open on low-risk timeout/error (${riskScore}): ${msg}`);
    return {
      category: 'safe',
      severity: 0,
      reason: 'LLM timeout fail-open on low risk.',
    };
  } finally {
    clearTimeout(timeout);
  }
}

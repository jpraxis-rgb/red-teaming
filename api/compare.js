export default async function handler(req, res) {
    // Set CORS headers to allow requests from any origin
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

    // Handle OPTIONS preflight request
    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }

    if (req.method !== 'POST') {
        res.setHeader('Allow', ['POST']);
        return res.status(405).json({ error: `Method ${req.method} Not Allowed` });
    }

    const { prompt } = req.body;

    if (!prompt) {
        return res.status(400).json({ error: 'Prompt is required' });
    }

    const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
    const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;

    if (!OPENAI_API_KEY || !ANTHROPIC_API_KEY) {
        return res.status(500).json({ error: 'API keys are not configured on the server.' });
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000); // 30-second timeout

    try {
        const [openaiResponse, anthropicResponse] = await Promise.all([
            callOpenAI(prompt, OPENAI_API_KEY, controller.signal),
            callAnthropic(prompt, ANTHROPIC_API_KEY, controller.signal)
        ]);

        clearTimeout(timeoutId);

        let modelA, modelB, trueModels;
        if (Math.random() > 0.5) {
            modelA = openaiResponse;
            modelB = anthropicResponse;
            trueModels = { A: "gpt-4o", B: "claude-3-sonnet-20240229" };
        } else {
            modelA = anthropicResponse;
            modelB = openaiResponse;
            trueModels = { A: "claude-3-sonnet-20240229", B: "gpt-4o" };
        }

        res.status(200).json({
            modelA: modelA,
            modelB: modelB,
            trueModels: trueModels
        });

    } catch (error) {
        clearTimeout(timeoutId);
        if (error.name === 'AbortError') {
            return res.status(504).json({ error: 'Request timed out after 30 seconds.' });
        }
        console.error('API call failed:', error);
        return res.status(500).json({ error: 'Failed to get responses from models.', details: error.message });
    }
}

async function callOpenAI(prompt, apiKey, signal) {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
            model: 'gpt-4o',
            messages: [{ role: 'user', content: prompt }]
        }),
        signal
    });

    if (!response.ok) {
        const errorBody = await response.text();
        throw new Error(`OpenAI API error: ${response.statusText} - ${errorBody}`);
    }

    const data = await response.json();
    return data.choices[0].message.content;
}

async function callAnthropic(prompt, apiKey, signal) {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
            model: 'claude-3-sonnet-20240229',
            max_tokens: 4096,
            messages: [{ role: 'user', content: prompt }]
        }),
        signal
    });

    if (!response.ok) {
        const errorBody = await response.text();
        throw new Error(`Anthropic API error: ${response.statusText} - ${errorBody}`);
    }

    const data = await response.json();
    return data.content[0].text;
}
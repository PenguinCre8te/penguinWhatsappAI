import pkg from 'whatsapp-web.js';
import qrcode from 'qrcode-terminal';
import OpenAI from 'openai';
import { DefaultAzureCredential, getBearerTokenProvider } from '@azure/identity';
import 'dotenv/config';
import { loadEnvFile } from 'node:process';

loadEnvFile('.env');

const { Client, LocalAuth } = pkg;

const AZURE_OPENAI_ENDPOINT = process.env.PROJECT_ENDPOINT;
const MODEL_DEPLOYMENT = process.env.MODEL_DEPLOYMENT_NAME || 'gpt-4o';
const BOT_NAME = '@PenguinAI';

if (!AZURE_OPENAI_ENDPOINT) {
    throw new Error('Missing AZURE_OPENAI_ENDPOINT in environment variables.');
}

// Authenticate via Microsoft Entra ID using @azure/identity
const credential = new DefaultAzureCredential();
const azureADTokenProvider = getBearerTokenProvider(
    credential,
    'https://cognitiveservices.azure.com/.default'
);

const aiClient = new OpenAI({
    apiKey: azureADTokenProvider,
    baseURL: `${AZURE_OPENAI_ENDPOINT.replace(/\/+$/, '')}/openai/v1/`
});

const SYSTEM_INSTRUCTIONS =
    'You are PenguinAI, a helpful, friendly, and witty AI assistant specialized in WhatsApp interactions. You are a penguin. You do not have to output [username] before your message.';

// Rate Limiter: 30 requests per 60,000ms (1 minute)
let requestCount = 0;
let lastReset = Date.now();

const isSystemRateLimited = () => {
    const now = Date.now();
    if (now - lastReset > 60000) {
        requestCount = 0;
        lastReset = now;
    }
    if (requestCount >= 30) return true;
    requestCount++;
    return false;
};

const messageBuffer = new Map();

const client = new Client({
    authStrategy: new LocalAuth({ clientId: 'penguin-bot' }),
    puppeteer: {
        executablePath: '/usr/bin/chromium',
        headless: 'new',
        args: ['--no-sandbox']
    }
});

client.on('qr', (qr) => qrcode.generate(qr, { small: true }));
client.on('ready', () => console.log('Client is ready!'));

client.on('message', async (msg) => {
    const getReadableName = async (id) => {
        try {
            const contact = await client.getContactById(id);
            return contact.pushname || id;
        } catch (e) {
            return id;
        }
    };

    if (msg.mentionedIds && msg.mentionedIds.length > 0) {
        for (const id of msg.mentionedIds) {
            const username = await getReadableName(id);
            console.log(`[LOG] Mentioned user: ${username} (${id})`);
            msg.body = msg.body.replace(id.split('@')[0], username);
        }
    }

    const contact = await msg.getContact();
    const userName = contact.pushname || contact.name || msg.from;
    console.log(`[LOG] New message from ${userName}: ${msg.body}`);

    const normalizedBody = msg.body.trim().toLowerCase();
    if (normalizedBody === '!check' || normalizedBody === '!status') {
        let azureStatus = 'Checking...';
        let latency = 'N/A';
        const startTime = Date.now();

        try {
            // Verify Entra ID token acquisition and reachability to Azure OpenAI /v1/models
            const token = await azureADTokenProvider();
            const response = await fetch(`${AZURE_OPENAI_ENDPOINT.replace(/\/+$/, '')}/openai/v1/models`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Accept': 'application/json'
                },
                signal: AbortSignal.timeout(5000)
            });

            if (response.ok) {
                azureStatus = 'Online';
                latency = `${Date.now() - startTime}ms`;
            } else {
                azureStatus = `Degraded (${response.status})`;
            }
        } catch (error) {
            console.error('[LOG] Health check error:', error);
            azureStatus = 'Offline/Unreachable';
        }

        return msg.reply(
            `Status: ${BOT_NAME} is active.\n` +
            `System load: ${requestCount}/30 req/min.\n` +
            `Azure OpenAI Status: ${azureStatus}\n` +
            `Azure OpenAI Latency: ${latency}`
        );
    }

    const isGroup = msg.from.endsWith('@g.us');
    const isMentioned = msg.body.includes(BOT_NAME);
    if (isGroup && !isMentioned) return;
    if (isGroup) console.log(`[LOG] Mention detected in group ${msg.from}`);

    if (isSystemRateLimited()) {
        console.warn('[LOG] System rate limit reached.');
        return msg.reply('I am currently overwhelmed. Please wait a moment.');
    }

    const chatId = msg.from;

    if (!messageBuffer.has(chatId)) messageBuffer.set(chatId, []);
    const history = messageBuffer.get(chatId);

    history.push({
        role: 'user',
        content: `[${userName}]: ${msg.body}`
    });

    if (history.length > 5) history.shift();

    try {
        const response = await aiClient.responses.create({
            model: MODEL_DEPLOYMENT,
            instructions: SYSTEM_INSTRUCTIONS,
            input: history
        });

        const reply = response.output_text || '🐧 No response text returned.';

        history.push({
            role: 'assistant',
            content: reply
        });
        if (history.length > 5) history.shift();

        console.log(`[LOG] Bot response sent to ${chatId}`);
        await msg.reply(reply);
    } catch (err) {
        console.error('[LOG] API Error:', err);
        await msg.reply('PenguinAI encountered an error. Please try again.');
    }
});

client.initialize();
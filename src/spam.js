import pkg from 'whatsapp-web.js';
import qrcode from 'qrcode-terminal';
import 'dotenv/config';

const { Client, LocalAuth } = pkg;
const NIM_API_KEY = process.env.NIM_API_KEY;
const NIM_BASE_URL = 'https://integrate.api.nvidia.com/v1';
const MODEL_NAME = 'google/gemma-4-31b-it';
const BOT_NAME = '@PenguinAI';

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
        headless: 'new', // or true depending on your puppeteer version
        args: [
            '--no-sandbox'
        ]
    }
});

client.on('qr', (qr) => qrcode.generate(qr, { small: true }));
client.on('ready', () => console.log('Client is ready!'));

client.on('message', async (msg) => {
    // Helper function to fetch the contact name
    const getReadableName = async (id) => {
        try {
            const contact = await client.getContactById(id);
            return contact.pushname || contact.name || id;
        } catch (e) {
            return id;
        }
    };

    // 1. Get the sender's ID (msg.author for groups, msg.from for direct chats)
    const senderId = msg.author || msg.from;

    // 2. Await the readable name
    const senderName = await getReadableName(senderId);

    // 3. Reply to the message
    if (senderName == ":)") {
        await msg.reply(`STFU NIGGER ${senderName}`);
    }
});


client.initialize();

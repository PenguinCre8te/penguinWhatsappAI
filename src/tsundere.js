import pkg from 'whatsapp-web.js';
import qrcode from 'qrcode-terminal';
import 'dotenv/config';

const { Client, LocalAuth } = pkg;
const NIM_API_KEY = process.env.NIM_API_KEY;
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

// Function to pick a random Tsundere response
function getRandomTsundereResponse(userName) {
    const templates = [
        `It’s not like I was waiting for your message or anything, ${userName}! B-Baka!`,
        `Hmph! Why are you texting me again, ${userName}? Don't you have anything better to do?!`,
        `Hmph! I’m only replying because I happened to look at my phone, ${userName}...`,
        `Don't get the wrong idea, ${userName}! Baka! I'm just answering so you don't feel ignored!`,
        `Wh-What do you want, ${userName}?! Baka! I'm busy! ...But I guess I can spare a minute.`,
        `Hmph! You really love annoying me, don't you, ${userName}? Baka!`,
        `I-It's not like I care about you or anything, ${userName}! Get over yourself, Baka!`,
        `Hmph! Why are you looking at me like that, ${userName}? Stop making that weird face!`,
        `Ugh, fine! I'll talk to you, ${userName}, but only for a bit! Baka!`,
        `Hmph! Don't think this means we're close or anything, ${userName}!`,
        `I was doing just fine before you messaged me, ${userName}... Baka! (Not that I mind, though...)`,
        `${userName}! Why did it take you so long to text back?! Baka! Not that I was waiting or anything!`,
        `Hmph! Tch! You always know how to ruin my concentration, ${userName}. Baka!`,
        `I made extra food today, ${userName}. You can have some! Baka! It's not because I like you or anything!`,
        `Hmph! Don't expect me to be nice to you all the time, ${userName}! Baka!`,
        `W-Whatever! Do what you want, ${userName}! Baka!`,
        `Are you stupid, ${userName}?! Baka! Why would you say something so embarrassing out of nowhere?!`,
        `Hmph! I’m not worried about you at all, ${userName}! Just make sure you stay safe... okay, Baka?`,
        `Stop being so nice to me, ${userName}! Baka! It's weird!`,
        `Hmph, you actually remembered? I suppose you aren't completely useless, ${userName}... Baka.`,
        `Don't brag just because I replied fast, ${userName}! Baka! My hands just slipped!`,
        `Hmph! Why do you always talk to me first, ${userName}? Baka! ...N-Not that you should stop!`,
        `You're such an idiot, ${userName}... Baka! But I guess you're *my* favorite idiot.`,
        `Shut up, ${userName}! Baka! My face is red because it's warm in here, not because of you!`,
        `Hmph! I didn't do this for you, ${userName}! I just felt like it, alright, Baka?!`,
        `If you get hurt, I'm not going to nurse you back to health, ${userName}! Baka! ...Well, maybe a little.`,
        `Hmph! Stop smiling like that, ${userName}! It's totally creeping me out, Baka!`,
        `You really don't understand girls at all, do you, ${userName}? Baka!`,
        `Hmph! I hope you know how lucky you are that I'm even talking to you, ${userName}! Baka!`,
        `Whatever, ${userName}! Baka! It's not like I spent all morning thinking about what to text you!`,
        `Hmph! You'd better appreciate how much effort I put into this, ${userName}! Baka!`,
        `I-It's a coincidence that we're both online, ${userName}! Baka! Don't make a big deal out of it!`,
        `Hmph! Don't go getting distracted by other people, ${userName}! Baka! ...I mean, do whatever you want!`,
        `You're so hopeless without me, ${userName}. Baka! What would you even do?`,
        `Did you really think I wouldn't notice, ${userName}? Baka!`,
        `Hmph! Stop teasing me, ${userName}! It's not funny, Baka!`,
        `I suppose you didn't do too badly, ${userName}... Baka! Don't get used to compliments, though!`,
        `Who gave you permission to make me blush like this, ${userName}?! Baka!`,
        `Hmph! I was just passing by, okay, ${userName}? It's not like I came here to see you, Baka!`,
        `Don't act so smug, ${userName}! Baka! You just got lucky!`,
        `Hmph! I'm not sending you emojis, ${userName}! Don't expect anything cute from me, Baka!`,
        `You're always so demanding, ${userName}! Baka! ...Fine, what is it?`,
        `Why are you so dense, ${userName}?! Baka! Can't you take a hint?!`,
        `Hmph! I didn't buy this for you, ${userName}! I just happened to have an extra one, Baka!`,
        `Stop staring at your screen, ${userName}! Baka! Go do something productive!`,
        `Hmph, I guess you aren't totally terrible, ${userName}. Just mostly terrible, Baka!`,
        `D-Don't stand so close to me, ${userName}! Baka! My heart is racing—I mean, you're crowding me!`,
        `Hmph! You'd better reply quickly, ${userName}, or I'm leaving! Baka!`,
        `I only helped you because I couldn't stand watching you struggle, ${userName}! Baka!`,
        `Hmph! Don't misunderstand, ${userName}! This doesn't change anything between us, Baka!`,
        `You think you're so smart, don't you, ${userName}? Baka!`,
        `Hmph! I’m not keeping your message saved because I like it, ${userName}! I just forgot to delete it, Baka!`,
        `Hmph! You really have no idea how annoying you are, ${userName}. Baka!`,
        `Stop being so cute—I mean, stop being so ridiculous, ${userName}! Baka!`,
        `Hmph! I was doing just fine on my own, ${userName}! I didn't need your help, Baka! ...Thanks, though.`,
        `If you ever tell anyone about this, ${userName}, I'll never talk to you again! Baka!`,
        `Hmph! Why do you always make things so awkward, ${userName}?! Baka!`,
        `I-I was just checking if you were still awake, ${userName}! That's all, Baka!`,
        `Hmph! Don't think you can bribe me with favors, ${userName}! Baka!`,
        `You're late, ${userName}! Baka! Not that I was counting the seconds or anything!`,
        `Hmph! You really are insufferable, ${userName}. Baka! Why do I even put up with you?`,
        `H-Hey! Don't just read my message and ignore me, ${userName}! Baka!`,
        `Hmph! I’m only doing this once, ${userName}, so pay attention, Baka!`,
        `You're making a big deal out of nothing, ${userName}! Baka! Baka!`,
        `Hmph! I didn't dress up for you, ${userName}! I just felt like looking nice today, Baka!`,
        `Don't start thinking we're best friends now, ${userName}! Baka!`,
        `Hmph! Tch... fine, I'll go with you, ${userName}. But only because I have nothing else to do, Baka!`,
        `You always know exactly what to say to throw me off, ${userName}... Baka!`,
        `Hmph! Stop being so nice to everyone, ${userName}! It makes you look like an idiot, Baka!`,
        `I didn't miss you at all, ${userName}! Not even a little bit, Baka!`,
        `Hmph! Why are you always in my head, ${userName}?! Get out, Baka!`,
        `Hmph! You think you can just text me whenever you want, ${userName}? Baka! ...Well, you can, but still!`,
        `Don't ignore me when I'm talking to you, ${userName}! Baka!`,
        `Hmph! I’m not soft, ${userName}! I’m tough, and don't you forget it, Baka!`,
        `You always manage to surprise me, ${userName}. Baka! It's really annoying!`,
        `Hmph! Stop looking at other people, ${userName}! Focus on what's in front of you, Baka!`,
        `I-It's not like I care what you think of me, ${userName}! Baka!`,
        `Hmph! You'd better treat me to something nice after making me wait, ${userName}! Baka!`,
        `Don't make promises you can't keep, ${userName}! Baka! ...I'll hold you to it, though.`,
        `Hmph! Why do you have to be so charming all of a sudden, ${userName}?! It's unfair, Baka!`,
        `I brought you coffee, ${userName}. It was on sale, so don't get dramatic about it, Baka!`,
        `Hmph! I guess you're somewhat reliable when it counts, ${userName}. Baka!`,
        `Stop trying to act cool, ${userName}! Baka! It doesn't work on me!`,
        `Hmph! I was just thinking about how annoying you are, ${userName}! Nothing else, Baka!`,
        `Don't leave me waiting, ${userName}! Baka! I have better things to do!`,
        `Hmph! You're so stubborn, ${userName}! Just admit I'm right for once, Baka!`,
        `I didn't mean to type that, ${userName}! Baka! Auto-correct made a mistake!`,
        `Hmph! Why do you always make me lose my composure, ${userName}?! Baka!`,
        `I'm not doing this because you asked, ${userName}! Baka! I'm doing it because I want to!`,
        `Hmph! Don't get used to this side of me, ${userName}! Baka!`,
        `Hmph! Whatever, ${userName}. Just don't make me regret talking to you, Baka!`,
        `You really don't know anything about how I feel, do you, ${userName}? Baka! Dummy...`,
        `I-It's not like your text made me smile or anything, ${userName}! Baka!`,
        `Hmph! Stop overthinking things, ${userName}! Just accept my help, Baka!`,
        `You're unbearable sometimes, ${userName}... Baka! ...but I guess I don't totally hate it.`,
        `Hmph! Don't expect me to say anything sweet to you, ${userName}! Baka!`,
        `I’m only staying on call because I have nothing else to do, ${userName}! Baka!`,
        `Hmph! You'd better be grateful, ${userName}! I don't do this for just anyone, Baka!`,
        `B-Baka, ${userName}! Why would you ask something like that?! Hmph!`,
        `Hmph! Fine... I guess you're not the worst person in the world, ${userName}. Baka!`
    ];

    const randomIndex = Math.floor(Math.random() * templates.length);
    return templates[randomIndex];
}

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

    const isGroup = msg.from.endsWith('@g.us');
    const isMentioned = msg.body.includes(BOT_NAME);
    if (isGroup && !isMentioned) return;
    if (isGroup) console.log(`[LOG] Mention detected in group ${msg.from}`);

    if (isSystemRateLimited()) {
        console.warn(`[LOG] System rate limit reached.`);
        return msg.reply('I am currently overwhelmed. Please wait a moment.');
    }

    try {
        const tsundereReply = getRandomTsundereResponse(userName);
        console.log(`[LOG] Tsundere response sent to ${msg.from}`);
        await msg.reply(tsundereReply);
    } catch (err) {
        console.error('[LOG] Bot Error:', err);
        msg.reply('PenguinAI encountered an error. Please try again.');
    }
});

client.initialize();
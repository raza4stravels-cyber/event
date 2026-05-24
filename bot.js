const { Client, GatewayIntentBits } = require("discord.js");
const https = require("https");
const fs = require("fs");

const config = require("./config.json");

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

function sendToChannel(channelId) {
  return new Promise((resolve, reject) => {
    const payload = fs.readFileSync("./payload.json", "utf8");
    const options = {
      hostname: "discord.com",
      path: `/api/v10/channels/${channelId}/messages`,
      method: "POST",
      headers: {
        Authorization: `Bot ${config.token}`,
        "Content-Type": "application/json",
        "Content-Length": Buffer.byteLength(payload),
      },
    };

    const req = https.request(options, (res) => {
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => {
        if (res.statusCode === 200 || res.statusCode === 201) {
          resolve(JSON.parse(data));
        } else {
          reject(new Error(`Discord API error ${res.statusCode}: ${data}`));
        }
      });
    });

    req.on("error", reject);
    req.write(payload);
    req.end();
  });
}

client.once("ready", () => {
  console.log(`Bot is online as ${client.user.tag}`);
  client.user.setActivity("Nitro Event 2026", { type: 0 });
});

client.on("messageCreate", async (message) => {
  if (message.author.bot) return;
  if (!message.content.startsWith("!")) return;

  const args = message.content.slice(1).trim().split(/ +/);
  const command = args.shift().toLowerCase();

  if (command === "send") {
    const channelId = args[0] || config.channelId;
    try {
      const msg = await sendToChannel(channelId);
      await message.reply(`Event sent! Message ID: \`${msg.id}\``);
    } catch (err) {
      await message.reply(`Failed to send: ${err.message}`);
    }
  }

  if (command === "ping") {
    await message.reply(`Pong! Latency: ${client.ws.ping}ms`);
  }
});

client.login(config.token).catch((err) => {
  console.error("Failed to login:", err.message);
  process.exit(1);
});

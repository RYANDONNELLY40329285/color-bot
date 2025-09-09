require('dotenv').config();

console.log({
  tokenPresent: !!process.env.DISCORD_TOKEN,
  app: process.env.APPLICATION_ID,
  guild: process.env.GUILD_ID
});

const { Client, GatewayIntentBits, Partials } = require('discord.js');

const RED_ROLE_NAME = 'Red';
const BLACK_ROLE_NAME = 'Black';

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers],
  partials: [Partials.GuildMember]
});

const cycles = new Map();

async function getRoles(guild) {
  const roles = await guild.roles.fetch();
  const red = roles.find(r => r.name === RED_ROLE_NAME);
  const black = roles.find(r => r.name === BLACK_ROLE_NAME);
  if (!red || !black) throw new Error('Make roles named "Red" and "Black" first.');
  return { red, black };
}

async function setColor(member, targetRole) {
  const { red, black } = await getRoles(member.guild);
  const remove = targetRole.id === red.id ? black : red;
  await member.roles.remove(remove).catch(() => {});
  await member.roles.add(targetRole);
}

client.on('interactionCreate', async i => {
  if (!i.isChatInputCommand()) return;

  try {
    // /color
    if (i.commandName === 'color') {
      const choice = i.options.getString('choice', true);
      const { red, black } = await getRoles(i.guild);
      const role = choice === 'red' ? red : black;
      const member = await i.guild.members.fetch(i.user.id);
      await setColor(member, role);
      return i.reply({ content: `✅ Your name is now **${role.name}**.`, ephemeral: true });
    }

    // /colorcycle
    if (i.commandName === 'colorcycle') {
      const sub = i.options.getSubcommand(true);
      const key = `${i.guild.id}:${i.user.id}`;

      if (sub === 'start') {
        if (cycles.has(key)) {
          return i.reply({ content: 'Cycle already running.', ephemeral: true });
        }

        const seconds = i.options.getNumber('seconds') ?? 300;
        const { red, black } = await getRoles(i.guild);
        const member = await i.guild.members.fetch(i.user.id);
        let useRed = true;

        const intervalId = setInterval(async () => {
          try {
            await setColor(member, useRed ? red : black);
            useRed = !useRed;
          } catch (err) {
            console.error('Cycle error:', err);
          }
        }, seconds * 1000);

        cycles.set(key, intervalId);
        return i.reply({ content: `🔄 Cycling every ${seconds} sec.`, ephemeral: true });
      }

      if (sub === 'stop') {
        const intervalId = cycles.get(key);
        if (!intervalId) {
          return i.reply({ content: 'No cycle running.', ephemeral: true });
        }
        clearInterval(intervalId);
        cycles.delete(key);
        return i.reply({ content: '🛑 Cycle stopped.', ephemeral: true });
      }
    }
  } catch (err) {
    console.error(err);
    return i.reply({ content: `⚠️ ${err.message}`, ephemeral: true });
  }
});

client.once('ready', () => console.log(`🤖 Logged in as ${client.user.tag}`));
client.login(process.env.DISCORD_TOKEN);

require('dotenv').config();
const { REST, Routes, SlashCommandBuilder } = require('discord.js');

const commands = [
  new SlashCommandBuilder()
    .setName('color')
    .setDescription('Set your name color')
    .addStringOption(o =>
      o.setName('choice')
       .setDescription('red or black')
       .setRequired(true)
       .addChoices(
         { name: 'red', value: 'red' },
         { name: 'black', value: 'black' }
       )
    )
    .toJSON(),

  new SlashCommandBuilder()
    .setName('colorcycle')
    .setDescription('Auto-toggle your color')
    .addSubcommand(s =>
      s.setName('start')
       .setDescription('Start cycling colors')
       .addNumberOption(o =>
         o.setName('seconds')
          .setDescription('Interval in seconds (e.g. 2 = every 2 sec)')
          .setMinValue(1)
       )
    )
    .addSubcommand(s =>
      s.setName('stop')
       .setDescription('Stop cycling colors')
    )
    .toJSON(),
];

const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);

(async () => {
  try {
    await rest.put(
      Routes.applicationGuildCommands(process.env.APPLICATION_ID, process.env.GUILD_ID),
      { body: commands }
    );
    console.log('✅ Slash commands registered.');
  } catch (err) {
    console.error(err);
  }
})();

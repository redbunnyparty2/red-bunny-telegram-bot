// Red Bunny Admin Bot - CONFIGURED AND READY!
// This bot is configured with your credentials

const TelegramBot = require('node-telegram-bot-api');
const { createClient } = require('@supabase/supabase-js');

// Configuration - ALREADY SET UP FOR YOU!
const BOT_TOKEN = '8530692494:AAFGEeYx5O__erx75hGPVzPOKD_jIEOr8uc';
const ADMIN_TELEGRAM_ID = '8570425092';
const SUPABASE_URL = 'https://aixagajccsyyfajfrzaa.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFpeGFnYWpjY3N5eWZhamZyemFhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk2MTk1MjEsImV4cCI6MjA4NTE5NTUyMX0.Ev9dU_5nJt8WFM8FYU9f4PEzFip13Gd0YeJBt5usOmo';

const bot = new TelegramBot(BOT_TOKEN, { polling: true });
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// Check if user is admin
function isAdmin(userId) {
  return userId.toString() === ADMIN_TELEGRAM_ID;
}

// /start command
bot.onText(/\/start/, (msg) => {
  const chatId = msg.chat.id;
  const firstName = msg.from.first_name || 'there';
  
  bot.sendMessage(chatId, `🐰 Welcome to Red Bunny, ${firstName}!\n\nClick the button below to find singles at the bar! 💕`, {
    reply_markup: {
      inline_keyboard: [[
        { text: '🐰 Find Singles Tonight', web_app: { url: 'https://red-bunny-frontend.onrender.com' }}
      ]]
    }
  });
});

// /stats command - Overall statistics
bot.onText(/\/stats/, async (msg) => {
  const chatId = msg.chat.id;
  const userId = msg.from.id;
  
  if (!isAdmin(userId)) {
    bot.sendMessage(chatId, '❌ Admin only command!');
    return;
  }
  
  try {
    // Get counts
    const [users, checkins, matches] = await Promise.all([
      supabase.from('users').select('id', { count: 'exact', head: true }),
      supabase.from('checkins').select('id', { count: 'exact', head: true }).eq('is_active', true),
      supabase.from('matches').select('id', { count: 'exact', head: true }).eq('is_match', true)
    ]);
    
    const message = `📊 *Red Bunny Statistics*\n\n` +
      `👥 Total Users: ${users.count || 0}\n` +
      `🔴 Currently Online: ${checkins.count || 0}\n` +
      `💕 Total Matches: ${matches.count || 0}\n\n` +
      `Use /online to see who's checked in now!`;
    
    bot.sendMessage(chatId, message, { parse_mode: 'Markdown' });
  } catch (error) {
    bot.sendMessage(chatId, '❌ Error fetching stats: ' + error.message);
  }
});

// /online command - See who's checked in
bot.onText(/\/online/, async (msg) => {
  const chatId = msg.chat.id;
  const userId = msg.from.id;
  
  if (!isAdmin(userId)) {
    bot.sendMessage(chatId, '❌ Admin only command!');
    return;
  }
  
  try {
    const { data: checkins, error } = await supabase
      .from('checkins')
      .select('*, users(*)')
      .eq('is_active', true)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    
    if (checkins.length === 0) {
      bot.sendMessage(chatId, '😴 No one is checked in right now!');
      return;
    }
    
    let message = `🔴 *Currently Checked In (${checkins.length})*\n\n`;
    
    checkins.forEach((checkin, index) => {
      const user = checkin.users;
      const name = user.name || user.first_name || 'Unknown';
      const username = user.username ? `@${user.username}` : '';
      const gender = user.gender ? (user.gender === 'male' ? '♂️' : '♀️') : '';
      const age = user.age || '?';
      const table = checkin.table_number;
      
      message += `${index + 1}. ${gender} ${name}, ${age} ${username}\n`;
      message += `   📍 Table ${table}\n\n`;
    });
    
    bot.sendMessage(chatId, message, { parse_mode: 'Markdown' });
  } catch (error) {
    bot.sendMessage(chatId, '❌ Error: ' + error.message);
  }
});

// /matches command - See recent matches
bot.onText(/\/matches/, async (msg) => {
  const chatId = msg.chat.id;
  const userId = msg.from.id;
  
  if (!isAdmin(userId)) {
    bot.sendMessage(chatId, '❌ Admin only command!');
    return;
  }
  
  try {
    const { data: matches, error } = await supabase
      .from('matches')
      .select('*, user1:user1_id(name, username), user2:user2_id(name, username)')
      .eq('is_match', true)
      .order('created_at', { ascending: false })
      .limit(20);
    
    if (error) throw error;
    
    if (matches.length === 0) {
      bot.sendMessage(chatId, '💔 No matches yet!');
      return;
    }
    
    let message = `💕 *Recent Matches (${matches.length})*\n\n`;
    
    matches.forEach((match, index) => {
      const user1 = match.user1.name || match.user1.username || 'User1';
      const user2 = match.user2.name || match.user2.username || 'User2';
      const date = new Date(match.created_at).toLocaleDateString();
      
      message += `${index + 1}. ${user1} ❤️ ${user2}\n`;
      message += `   ${date}\n\n`;
    });
    
    bot.sendMessage(chatId, message, { parse_mode: 'Markdown' });
  } catch (error) {
    bot.sendMessage(chatId, '❌ Error: ' + error.message);
  }
});

// /users command - See all users
bot.onText(/\/users/, async (msg) => {
  const chatId = msg.chat.id;
  const userId = msg.from.id;
  
  if (!isAdmin(userId)) {
    bot.sendMessage(chatId, '❌ Admin only command!');
    return;
  }
  
  try {
    const { data: users, error } = await supabase
      .from('users')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);
    
    if (error) throw error;
    
    if (users.length === 0) {
      bot.sendMessage(chatId, '👥 No users registered yet!');
      return;
    }
    
    let message = `👥 *All Users (${users.length})*\n\n`;
    
    users.forEach((user, index) => {
      const name = user.name || user.first_name || 'Unknown';
      const username = user.username ? `@${user.username}` : '';
      const gender = user.gender ? (user.gender === 'male' ? '♂️' : '♀️') : '❓';
      const age = user.age || '?';
      
      message += `${index + 1}. ${gender} ${name}, ${age} ${username}\n`;
    });
    
    bot.sendMessage(chatId, message, { parse_mode: 'Markdown' });
  } catch (error) {
    bot.sendMessage(chatId, '❌ Error: ' + error.message);
  }
});

// /help command
bot.onText(/\/help/, (msg) => {
  const chatId = msg.chat.id;
  const userId = msg.from.id;
  
  if (!isAdmin(userId)) {
    bot.sendMessage(chatId, 'Use /start to open Red Bunny! 🐰');
    return;
  }
  
  const message = `🐰 *Red Bunny Admin Commands*\n\n` +
    `/stats - Overall statistics\n` +
    `/online - See who's checked in now\n` +
    `/matches - See recent matches\n` +
    `/users - See all registered users\n` +
    `/help - Show this message`;
  
  bot.sendMessage(chatId, message, { parse_mode: 'Markdown' });
});

console.log('🐰 Red Bunny Admin Bot is running!');
console.log('Send /stats to your bot to see statistics!');

import Message from "../models/messageModel.js";
import Chat from "../models/chatModel.js";

const FALLBACK_QUOTES = [
  { quote: "The only way to do great work is to love what you do.", author: "Steve Jobs" },
  { quote: "Simplicity is the soul of efficiency.", author: "Austin Freeman" },
  { quote: "First, solve the problem. Then, write the code.", author: "John Johnson" },
];

const getRandomQuote = async () => {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const response = await fetch("https://dummyjson.com/quotes/random", {
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!response.ok) throw new Error(`Quote API status ${response.status}`);
    const data = await response.json();
    return { quote: data.quote, author: data.author };
  } catch (err) {
    console.log("Quote API failed, using fallback:", err.message);
    return FALLBACK_QUOTES[Math.floor(Math.random() * FALLBACK_QUOTES.length)];
  }
};

const createMesage = async ({ userId, chatId, text, isSentByUser }) => {
  const newMessage = new Message({
    userId,
    chatId,
    text,
    isSentByUser,
  });

  const chat = await Chat.findById(chatId);

  if (newMessage) {
    chat.messages.push(newMessage._id);
  }

  await Promise.all([chat.save(), newMessage.save()]);

  return newMessage;
};

export const addNewMessage = async (req, res) => {
  try {
    const { text } = req.body;
    const { id: chatId } = req.params;
    const userId = req.user._id;

    const userMessage = await createMesage({
      userId,
      chatId,
      text,
      isSentByUser: true,
    });

    setTimeout(async () => {
      try {
        const { quote, author } = await getRandomQuote();
        await createMesage({
          userId,
          chatId,
          text: `${quote}\n- ${author}`,
          isSentByUser: false,
        });
      } catch (err) {
        console.log("Error creating quote message", err.message);
      }
  }, 3000);
    res.status(201).json([userMessage]);
  } catch (err) {
    console.log("Error in addNewMessage", err.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const updateMessage = async (req, res) => {
  try {
    const { text } = req.body;
    const { id } = req.params;

    const message = await Message.findById(id);

    message.text = text;

    await message.save();
    res.status(200).json(message);
  } catch (err) {
    console.log("Error in updateMessage", err.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

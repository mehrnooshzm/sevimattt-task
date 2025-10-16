import { useState, useEffect } from "react";
import axios from "axios";
import { apiKey, apiModel } from "../setting";

export interface Message {
  text: string;
  sender: "user" | "bot";
  status: "success" | "error";
}

const useChatbot = () => {
  const [messages, setMessages] = useState<Message[]>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("chatHistory");
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch (e) {
          console.error("Failed to parse chatHistory:", e);
        }
      }
    }
    return [];
  });

  const [loadingIndex, setLoadingIndex] = useState<number | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("chatHistory", JSON.stringify(messages));
    }
  }, [messages]);

  const delay = (ms: number) =>
    new Promise((resolve) => setTimeout(resolve, ms));

  const sendMessage = async (message: string, index = 0) => {
    if (!message.trim()) return;

    const newMessage: Message = {
      text: message,
      sender: "user",
      status: "success",
    };
    console.log("ii", index);
    if (index === -1) setMessages((prev) => [...prev, newMessage]);
    setLoadingIndex(index);
    await delay(500);

    try {
      const response = await axios.post(
        `https://api-inference.huggingface.co/models/${apiModel}`,
        { inputs: message },
        {
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
        }
      );

      const botMessage = response.data[0]?.summary_text;
      const successMessage: Message = {
        text: botMessage,
        sender: "bot",
        status: "success",
      };

      setMessages((prev) => {
        if (index > 0 && index < prev.length) {
          return prev.map((msg, i) => (i === index ? successMessage : msg));
        }

        return [...prev, successMessage];
      });
    } catch (error) {
      const errorMessage: Message = {
        text: "Error: Could not fetch AI response.",
        sender: "bot",
        status: "error",
      };
      console.log("jjjjj", error);
      setMessages((prev) => {
        if (index > 0 && index < prev.length) {
          console.log(
            "call",
            prev.map((msg, i) => (i === index ? errorMessage : msg))
          );
          return prev.map((msg, i) => (i === index ? errorMessage : msg));
        }

        return [...prev, errorMessage];
      });
    } finally {
      setLoadingIndex(null);
    }
  };

  const clearHistory = () => {
    setMessages([]);
    if (typeof window !== "undefined") {
      localStorage.removeItem("chatHistory");
    }
  };

  return { messages, sendMessage, loadingIndex, clearHistory };
};

export default useChatbot;

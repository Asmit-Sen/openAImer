"use client";

import { MyAgentUIMessage } from "@/lib/agents/orchestrator";
import { useChat } from "@ai-sdk/react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { GoPaperclip } from "react-icons/go";
import { IoMdCloseCircle } from "react-icons/io";
import { IoArrowUpOutline } from "react-icons/io5";
import ReactMarkdown from "react-markdown";
import { demoQuestions as questions } from "./demoQuestions";


type AttachedImage = {
  id: string;
  file: File;
  previewUrl: string;
};

export default function Chat() {
  const [input, setInput] = useState("");
  const [attachedImages, setAttachedImages] = useState<AttachedImage[]>([]);
  const { messages, sendMessage } = useChat<MyAgentUIMessage>();
  const endRef = useRef<HTMLDivElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const attachedImagesRef = useRef<AttachedImage[]>([]);
  const lastMessage = messages[messages.length - 1];
  const lastTextLength = lastMessage
    ? lastMessage.parts.reduce((total, part) => {
      if (part.type === "text") {
        return total + part.text.length;
      }
      return total;
    }, 0)
    : 0;

  useEffect(() => {
    attachedImagesRef.current = attachedImages;
  }, [attachedImages]);

  useEffect(() => {
    return () => {
      attachedImagesRef.current.forEach((image) => {
        URL.revokeObjectURL(image.previewUrl);
      });
    };
  }, []);

  const submitCurrentMessage = () => {
    if (!input.trim() && attachedImages.length === 0) {
      return;
    }

    const fileTransfer = new DataTransfer();
    attachedImages.forEach((image) => fileTransfer.items.add(image.file));

    sendMessage({
      text: input.trim() || undefined,
      files: fileTransfer.files,
    });

    setInput("");
    attachedImages.forEach((image) => {
      URL.revokeObjectURL(image.previewUrl);
    });
    setAttachedImages([]);
    if (imageInputRef.current) {
      imageInputRef.current.value = "";
    }
  };

  const handleSubmit = (e: React.SubmitEvent) => {
    e.preventDefault();
    submitCurrentMessage();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submitCurrentMessage();
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.currentTarget.files ?? []).filter((file) =>
      file.type.startsWith("image/"),
    );

    if (files.length === 0) {
      e.currentTarget.value = "";
      return;
    }

    setAttachedImages((previousImages) => [
      ...previousImages,
      ...files.map((file) => ({
        id: `${file.name}-${file.lastModified}-${crypto.randomUUID()}`,
        file,
        previewUrl: URL.createObjectURL(file),
      })),
    ]);

    e.currentTarget.value = "";
  };

  const handleRemoveImage = (id: string) => {
    setAttachedImages((previousImages) => {
      const nextImages = previousImages.filter((image) => image.id !== id);
      const removedImage = previousImages.find((image) => image.id === id);

      if (removedImage) {
        URL.revokeObjectURL(removedImage.previewUrl);
      }

      return nextImages;
    });
  };

  useEffect(() => {
    if (!lastMessage) {
      return;
    }
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, lastMessage, lastMessage?.id, lastTextLength]);

  return (
    <div className="relative flex flex-col h-full pb-10 justify-between">
      {/* chats container */}
      <div className="overflow-y-auto flex-1 pt-30 chat-scroll mask-[linear-gradient(to_bottom,black_0%,black_70%,transparent_100%)]">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`mb-3 flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[75%] rounded-3xl px-4 py-3 shadow-sm ${message.role === "user"
                ? "bg-linear-to-b from-neutral-900/60 to-neutral-900/90 text-white rounded-br-sm"
                : "bg-linear-0 from-neutral-100/60 to-neutral-100/80 text-neutral-900 rounded-4xl rounded-bl-sm"
                }`}
            >
              {message.role === "user" && (
                <div className="text-xs uppercase tracking-wide opacity-70 mb-1">
                  You
                </div>
              )}
              {message.parts.map((part, index) => {
                if (part.type === "text") {
                  return (
                    <span key={index} className="prose prose-sm lg:prose-base">
                      <ReactMarkdown>{part.text}</ReactMarkdown>
                    </span>
                  );
                }

                if (part.type === "file" && part.mediaType.startsWith("image/")) {
                  return (
                    <div
                      key={index}
                      className="mb-3 overflow-hidden w-50 h-50 rounded-2xl border border-white/15 bg-black/10"
                    >
                      <Image
                        src={part.url}
                        alt={part.filename ?? "Attached image"}
                        width={640}
                        height={480}
                        unoptimized
                        className="h-full w-full object-cover"
                      />
                    </div>
                  );
                }

                if (part.type === "file") {
                  return (
                    <div
                      key={index}
                      className="mb-3 rounded-2xl border border-white/15 bg-black/10 px-3 py-2 text-sm"
                    >
                      {part.filename ?? "Attached file"}
                    </div>
                  );
                }

                return null;
              })}
            </div>
          </div>
        ))}
        <div className="h-50" ref={endRef} />
      </div>

      <div className="flex flex-col justify-center gap-3 w-full mt-4">
        <div className="flex justify-center gap-3">
          {/* list of demo questions */}
          {questions.length > 0 && questions.map((question, index) => (
            <div
              key={index}
              onClick={() => { setInput(question); }}
              className="cursor-pointer rounded-sm border border-white/20 bg-white/20 px-2 py-1 text-xs font-light text-white transition hover:bg-white/30"
            >
              {question}
            </div>))}
        </div>

        <form
          className="flex justify-center items-center min-w-80 w-full bg-linear-to-b from-neutral-100/30 to-neutral-100/20 shadow-neutral-100/50 shadow-2xs rounded-[38px] p-5 gap-6 backdrop-blur-2xl"
          onSubmit={handleSubmit}
        >

          {/* input bar */}
          <div className="flex flex-1 flex-col gap-3">
            {attachedImages.length > 0 && (
              <div className="flex flex-wrap gap-3">
                {attachedImages.map((image) => (
                  <div
                    key={image.id}
                    className="group relative h-15 w-15 overflow-hidden rounded-xl border border-white/20 bg-white/10"
                  >
                    <Image
                      src={image.previewUrl}
                      alt={image.file.name}
                      fill
                      unoptimized
                      className="object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveImage(image.id)}
                      className="absolute right-1 top-1 opacity-0 transition group-hover:opacity-100 "
                    >
                      <IoMdCloseCircle color="white" size={20} />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <textarea
              autoFocus
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type a message..."
              className=" outline-0 flex-1 rounded-lg p-2 overflow-y mb-5 decoration-0 resize-none textarea-scroll"
            />
          </div>
          <label className="cursor-pointer self-end rounded-full border border-white/20 bg-white/20 px-4 py-3 text-sm font-medium text-white transition hover:bg-white/30">
            <GoPaperclip size={"18"} />
            <input
              ref={imageInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleImageChange}
              className="hidden"
            />
          </label>
          <button
            type="submit"
            disabled={input.trim().length === 0 && attachedImages.length === 0}
            className="text-black p-3 bg-linear-to-b from-white/70 to-neutral-400 shadow-xs shadow-black/30 rounded-full self-end"
          >
            <IoArrowUpOutline size={"20"} />
          </button>
        </form>
      </div>
    </div>
  );
}

'use client'
import React, { useState } from 'react';
import styles from './Chat.module.css';
import { Button, ScrollShadow, Avatar, Input } from "@heroui/react";


//chatMsg is the collection on the entire chat
//submitMsg is the function which connects to the socket to have
// the live message sent to everyone
//user is the current user
export function Chat({ chatMsg, submitMsg, user }) {
    const [currentMessage, setCurrentMessage] = useState('');

    //sends the message, the if statements checks if the message is empty 
    //after removing leading/trailing spaces
    const handleSendMessage = () => {
        if (currentMessage.trim()) {
          submitMsg(currentMessage);
          setCurrentMessage('');
        }
    };

    return (
        <div className={styles.chatContainer}>
            <ScrollShadow className={styles.chatMessages}>
                {chatMsg.map((message, index) => (
                  message.announce ? (
                    <div key={index} className={styles.announce}>
                      {message.content}
                    </div>
                  ) : message.user !== user ? (
                    <div key={index} className={styles.messageRow}>
                      <Avatar showFallback alt={message.user} size="md" name={message.user} />
                      <div className={styles.bubble}>
                        <div className={styles.bubbleMeta}>{message.user}</div>
                        <div className={styles.bubbleText}>{message.content}</div>
                      </div>
                    </div>
                  ) : (
                    <div key={index} className={styles.userMessageRow}>
                      <div className={styles.bubbleSelf}>
                        <div className={styles.bubbleMeta}>You</div>
                        <div className={styles.bubbleText}>{message.content}</div>
                      </div>
                      <Avatar showFallback alt={message.user} size="md" name={message.user} />
                    </div>
                  )
                ))}
            </ScrollShadow>
            <div className={styles.inputSection}>
                <div className={styles.inputControl}>
                  <Input
                    aria-label="Message"
                    placeholder="Type a message"
                    value={currentMessage}
                    onValueChange={setCurrentMessage}
                    variant="bordered"
                    size="lg"
                    radius="lg"
                    className={styles.messageInput}
                  />
                  <Button
                    onPress={handleSendMessage}
                    color="primary"
                    variant="solid"
                    size="lg"
                    radius="lg"
                    className={styles.sendButton}
                  >
                    Send
                  </Button>
                </div>
            </div>
        </div>
    );
};
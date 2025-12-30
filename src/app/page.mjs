'use client'
import './globals.css'
import { useEffect, useState } from 'react';
import { Button, Input } from "@heroui/react";
import styles from './homepage.module.css'
import { useRouter } from "next/navigation";
import { generateGuestName, getGuestName, setGuestName } from '@/utils/dataChannel.mjs';
import Link from 'next/link';

export default function Home() {
  const router = useRouter();
  const [nickname, setNickname] = useState('');

  useEffect(() => {
    // Generate a default guest name on load
    const existingName = getGuestName();
    setNickname(existingName);
  }, []);

  const handleStartSinging = () => {
    // Save the nickname to localStorage
    if (nickname.trim()) {
      setGuestName(nickname.trim());
    } else {
      setGuestName(generateGuestName());
    }
    router.push('/dashboard');
  };

  const handleNicknameChange = (e) => {
    setNickname(e.target.value);
  };

  return (
    <div>
      <h1 className={styles.title}>
        Ripple Live
      </h1>
      <h5 className={styles.header}> 
        The very odd Karaoke experience
      </h5>
      <div className={styles.buttons}>
        <div className={styles.startContainer}>
          <Input
            label="Your Nickname"
            placeholder="Enter a nickname"
            variant="bordered"
            size="lg"
            radius="lg"
            value={nickname}
            onChange={handleNicknameChange}
            className={styles.nicknameInput}
            classNames={{
              input: "text-white",
              label: "text-white"
            }}
          />
          <button className={styles.login} onClick={handleStartSinging}>
            <div className={styles.slideIn}>
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="80px" height="80px">
                <g data-name="check in">
                  <path d="M27.9 2.58a.86.86 0 0 0-.07-.1.71.71 0 0 0-.19-.23h-.09a1.12 1.12 0 0 0-.25-.11.86.86 0 0 0-.17 0L27 2H12a1 1 0 0 0-1 1v6a1 1 0 0 0 2 0V4h7.19l-3.48 1A1 1 0 0 0 16 6v19h-3v-3a1 1 0 0 0-2 0v4a1 1 0 0 0 1 1h4v2a1 1 0 0 0 .4.8 1 1 0 0 0 .6.2 1 1 0 0 0 .29 0l10-3a1 1 0 0 0 .71-1V3a1 1 0 0 0-.1-.42zM26 25.26l-8 2.4V6.74l8-2.4z"/><path d="m11.71 19.71 3-3a1 1 0 0 0 .21-.33 1 1 0 0 0 0-.76 1 1 0 0 0-.21-.33l-3-3a1 1 0 0 0-1.42 1.42l1.3 1.29H5a1 1 0 0 0 0 2h6.59l-1.3 1.29a1 1 0 0 0 0 1.42 1 1 0 0 0 1.42 0zM20 17a1 1 0 0 0 0-2 1 1 0 0 0 0 2z"/>
                </g>
              </svg>
            </div>
            Start Singing
          </button>
        </div>
      </div>

      <div className={styles.creditFile}>
        <div>
          <a className={styles.references} href="credit.html" target="_blank">credits</a>
        </div>
      </div>
    </div>
  );
}
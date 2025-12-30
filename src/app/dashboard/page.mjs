'use client'
import styles from './dashboard.module.css'
import { Card, CardHeader, CardBody, Image } from "@heroui/react";
import { Modal, ModalContent, ModalHeader, ModalBody, ModalFooter, Button, useDisclosure, Input } from "@heroui/react";
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Notification } from '@/components/Notification/Notification.mjs';
import { generateRoomId, getGuestName } from '@/utils/dataChannel.mjs';

export default function Page() {
  const router = useRouter();
  const { isOpen, onOpen, onOpenChange } = useDisclosure();
  const [roomNumber, setRoomNumber] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [guestName, setGuestName] = useState('');

  useEffect(() => {
    // Get guest name from localStorage
    const name = getGuestName();
    setGuestName(name);
  }, []);

  const handleRoomNumberChange = (event) => {
    setRoomNumber(event.target.value);
  };

  const handleCreateRoom = () => {
    // Generate room ID client-side
    const newRoomId = generateRoomId();
    router.push('/dashboard/' + newRoomId);
  }

  const handleJoinRoom = () => {
    if (!roomNumber.trim()) {
      setErrorMessage('Please enter a room number');
      return;
    }
    router.push('/dashboard/' + roomNumber.trim());
  }

  const resetErrorMessage = () => {
    setErrorMessage('');
  };

  const handleBackToHome = () => {
    router.replace('/');
  }

  return (
    <div>
      <div>
        <h2 className={styles.dashboard_header}>Ripple Live Karaoke</h2>
        <div className={styles.logout_container}>
          <span className={styles.welcomeText}>Welcome, {guestName}!</span>
          <Button onPress={handleBackToHome} className={styles.logout} size="lg" radius="lg">Change Name</Button>
        </div>
        <div className={styles.roomBtns}>

          <div className={styles.roomBtnContainer}>
            <div className={`${styles.roomBtnContainerBorderTopRight} ${styles.roomBtnContainerBorder}`}></div>
            <Button onPress={handleCreateRoom} color="primary" variant="shadow" className={styles.createRoom} size="lg" radius="lg">Create a new Room</Button>
            <div className={`${styles.roomBtnContainerBorderBottomLeft}  ${styles.roomBtnContainerBorder}`}></div>
          </div> 
          <div className={styles.roomBtnContainer}>
            <div className={`${styles.roomBtnContainerBorderTopRight} ${styles.roomBtnContainerBorder}`}></div>
            <Button onClick={onOpen} color="secondary" variant="shadow" className={styles.joinRoom} size="lg" radius="lg">Join Existing Room</Button>
            <div className={`${styles.roomBtnContainerBorderBottomLeft}  ${styles.roomBtnContainerBorder}`}></div>
          </div>
        </div>

        <ul className={styles.room_container}>
          <Modal
            isOpen={isOpen}
            onOpenChange={onOpenChange}
            placement="top-center"
          >
            <ModalContent>
              {(onClose) => (
                <>
                  <ModalHeader className="flex flex-col gap-1">Enter The Room Number to Join Karaoke Room</ModalHeader>
                  <ModalBody>
                    <Input
                      autoFocus
                      label="Karaoke Room Number"
                      placeholder=" Room Number"
                      variant="bordered"
                      size="lg"
                      radius="lg"
                      value={roomNumber}
                      onChange={handleRoomNumberChange}
                    />
                    <div className="flex py-2 px-1 justify-between">
                    </div>
                  </ModalBody>
                  <ModalFooter>
                    <Button color="danger" variant="flat" onPress={onClose} size="lg" radius="lg">
                      Let me think About it
                    </Button>
                    <Button color="primary" onPress={handleJoinRoom} size="lg" radius="lg">
                      Join and SING!
                    </Button>
                  </ModalFooter>
                </>
              )}
            </ModalContent>
          </Modal>

        </ul>
        {errorMessage && <Notification message={errorMessage} callback={resetErrorMessage} />}
      </div>
    </div>
  )
}
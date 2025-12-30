// Notification.mjs
'use client'
import { useEffect, useState } from 'react';
import { Modal, ModalContent, ModalHeader, ModalBody, ModalFooter, Button, useDisclosure } from '@heroui/react';

//this class is for debugging purposes, shows the error and the location of error in code
export function Notification({ message, callback}){
    const { isOpen, onOpen, onClose } = useDisclosure();
    const [backdrop, setBackdrop] = useState('opaque')
    const backdrops = ["opaque", "blur", "transparent"];
    useEffect(() => {
        if (message) {
            setBackdrop("blur")
            onOpen();
        }
        
    }, [message, onOpen]);

    useEffect(() => {
        console.log(message) 

        
    }, []);

    const handleCloseForm = () => {
        onClose();
        callback();
    };

    return (
        <Modal size = 'xs' backdrop={backdrop} isOpen={isOpen} onClose={handleCloseForm} hideCloseButton='true'>
            <ModalContent>
                <ModalHeader>Error</ModalHeader>
                <ModalBody>
                    <p className='text-center'>{message}</p>
                </ModalBody>
                <ModalFooter>
                    <Button color="danger" onPress={handleCloseForm} size="lg" radius="lg">
                        OK
                    </Button>
                </ModalFooter>
            </ModalContent>
        </Modal>
    );
};

'use client'
import React, { useState, useEffect, useRef } from 'react';
import styles from '../Camera.module.css';
import { Select, SelectItem } from "@heroui/react";
import { facialEffects } from '@/public/face-filters/filterDetails.mjs';

//stream is the current user's camera
//we need to pass selectEffect down so that it can be shown to everyone when it changes
export function SelfCam({ stream, selectEffect }) {
  const mainVideo = useRef();
  const [isEffectsPanelVisible, setIsEffectsPanelVisible] = useState(false);

  /* this updates the camera, the stream is essentially the user camera data */
  useEffect(() => {
    mainVideo.current.srcObject = stream;
  }, [stream]);


  const toggleFacialEffect = (event) => {
    selectEffect(event.target.value);
  };

  //the two functions below handles opening the dropdown for adding facial effects
  const handleExpandClick = () => {
    setIsEffectsPanelVisible(current => !current);
  };

  const handleClose = () => {
    setIsEffectsPanelVisible(false); // This closes the panel
  };


  return (
    <div key="mainVideo" className={styles.cameraUi} >
      <video ref={mainVideo} autoPlay playsInline muted/>
      <div className={styles.videoName}>You</div>
      <button className={styles.expandBar} onClick={handleExpandClick}>&gt;&gt;</button>
      <Select
        className={styles.effectsPanel}
        items={facialEffects}
        label="Select a Facial Effect"
        defaultSelectedKeys={["None"]}
        selectionMode="single"
        size="lg"
        radius="lg"
        variant="bordered"
        onChange={toggleFacialEffect} // Binding the onChange handler
        style={{ display: isEffectsPanelVisible ? 'flex' : 'none' }}
        onMouseLeave={handleClose}
      >
        {(item) => (
          <SelectItem key={item.name} className="capitalize">
            {item.name}
          </SelectItem>
        )}
      </Select>
    </div>
  );
}



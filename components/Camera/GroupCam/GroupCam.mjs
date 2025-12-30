'use client'
import React, { useState, useEffect, useRef } from 'react';
import styles from '../Camera.module.css';

export function GroupCam({ members }) {
  const videoRefs = useRef([]);
  const [muteStatus, setMuteStatus] = useState({});

  const processMute = (event, memberId) => {
    // Toggle mute status
    setMuteStatus(prevStatus => {
      const newStatus = { ...prevStatus, [memberId]: !prevStatus[memberId] };
      return newStatus;
    });
  };

  useEffect(() => {
    // create reference to camera for each user, when a new user is added into the room, 
    // the ?? ensures that only new users that are added that do not have a ref gets created.
    videoRefs.current = members.map((_, index) => videoRefs.current[index] ?? React.createRef());
    
    //if a user leaves, also remove their mute status
    setMuteStatus(prevStatus => {
      const memberIds = members.map(member => member.id);
      let newStatus = { ...prevStatus };
      for (const memberId in newStatus) {
        if (!memberIds.includes(memberId)) delete newStatus[memberId];
      }
      return newStatus;
    });
  }, [members]);

  return (
    <div>
      {members.map(member => (
        <div key={member.id} className={styles.cameraUi}>
          <video ref={videoRef => videoRef && (videoRef.srcObject = member.content) && (videoRef.muted = muteStatus[member.id])} autoPlay playsInline />
          <div className={styles.videoName}>{member.user}</div>
          <img
            src={muteStatus[member.id] ? "/mute.png" : "/speaker.png"}
            className={styles.mute}
            onClick={(e) => processMute(e, member.id)}
          />
        </div>
      ))}
    </div>
  );
}



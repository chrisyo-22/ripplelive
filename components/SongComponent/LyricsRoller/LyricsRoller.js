'use client'
import styles from './LyricsRoller.module.css';
import React from 'react';
import { useState, useEffect, useRef } from 'react';
import { findCurrentLyricsIndex } from './helper.mjs';
import { Pitch } from '../Pitch/Pitch.mjs'

//lyrics data is the current song's lyrics we use it in conjunction with helper.mjs to display the lyrics of the song
//audioRef references the song details component, and it allows us to update the pitch component
//updateScore and localScore are useing the pitch data from the mic to set the bars of the pitch component
export function LyricsRoller({ lyricsData, audioRef, updateScore, localScore }) {

    const lyricsListRef = useRef(null);
    const lyricsContainerRef = useRef(null);
    const [currentIndex, setCurrentIndex] = useState(null); // track the current index
    const [currentTime, setCurrentTime] = useState(0);

    useEffect(() => {
        if (!audioRef.current) return;

        // Listener for the timeupdate event on the audio element
        const audioElement = audioRef.current;
        const handleTimeUpdate = () => {
            setCurrentTime(audioElement.currentTime);
        };

        audioElement.addEventListener('timeupdate', handleTimeUpdate);

        // Cleanup function to remove the event listener
        return () => {
            audioElement.removeEventListener('timeupdate', handleTimeUpdate);
        };
    }, [audioRef]);

    //creates the lyrics roller elements
    useEffect(() => {
        if (lyricsData === null) return;
        const frag = document.createDocumentFragment();
        for (let i = 0; i < lyricsData.length; i++) {
            let li = document.createElement('li')
            li.textContent = lyricsData[i].words;
            frag.appendChild(li);
        }
        // Clear the lyrics list before appending new lyrics
        lyricsListRef.current.innerHTML = '';
        lyricsListRef.current.appendChild(frag);

    }, [lyricsData]);

    // This effect updates the current index 
    // that is used to put focus on the current song lyrics
    useEffect(() => {
        if (lyricsData === null) return;
        const newIndex = findCurrentLyricsIndex(currentTime, lyricsData);

        // Only set the current index if it's different from the current state
        if (newIndex !== currentIndex) {
            setCurrentIndex(newIndex);
        }
    }, [currentTime, lyricsData, currentIndex]);

    // This effect handles the UI changes when the index changes
    useEffect(() => {
        if (lyricsData === null || !lyricsListRef.current || currentIndex === null) return;

        let container_height = lyricsContainerRef.current.clientHeight;
        let liHeight = lyricsListRef.current.children[0].clientHeight;
        //let maxOffset = lyricsListRef.current.clientHeight - container_height;

        let offset = liHeight * currentIndex + liHeight / 2 - container_height / 2;
        if (offset < 0) offset = 0;
        //if (offset > maxOffset) offset = maxOffset;

        lyricsListRef.current.style.transform = `translateY(-${offset}px)`;

        // Remove highlight from previously active element
        //let previousActiveLi = lyricsListRef.current.querySelector('.activeLine');
        //need to remove all activeLine because if the audio is drag, the previousActiveLine will not be reset.
        Array.from(lyricsListRef.current.children).forEach(li => {
            li.classList.remove(styles.activeLine);
        });

        // Highlight new active element
        let newActiveLi = lyricsListRef.current.children[currentIndex];
        if (newActiveLi) {
            newActiveLi.classList.add(styles.activeLine);
        }
    }, [currentIndex]); // Only re-run this effect if the currentIndex changes

    return (
        !lyricsData ? (
            <div>Loading lyrics...</div>
        ) : (
            <div className={styles.lyricsContainerBorder}>
            <div className={styles.lyricsContainer} ref={lyricsContainerRef}>
                <ul className={styles.lyricsList} ref={lyricsListRef}>
                </ul>
                <div className={styles.pitch}>
                    <Pitch audioRef={audioRef} updateScore={updateScore} localScore={localScore}></Pitch>
                </div>
            </div></div>
        )
    );
};
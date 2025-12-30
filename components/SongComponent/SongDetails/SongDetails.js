'use client'
import styles from './SongDetails.module.css';
import React from 'react';
import { useState, useEffect, useRef } from 'react';
import { Card, CardBody, Image, Button, Slider } from "@heroui/react";
import { PauseCircleIcon } from "./PauseCircleIcon";
import { PlayCircleIcon } from "./PlayCircleIcon";

const VolumeIcon = ({ size = 24, ...props }) => (
    <svg
        aria-hidden="true"
        fill="none"
        focusable="false"
        height={size}
        role="presentation"
        viewBox="0 0 24 24"
        width={size}
        {...props}
    >
        <path
            d="M11 5L6 9H2V15H6L11 19V5Z"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
        />
        <path
            d="M15.54 8.46C16.4774 9.39764 17.0039 10.6692 17.0039 11.995C17.0039 13.3208 16.4774 14.5924 15.54 15.53"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
        />
    </svg>
);

export function SongDetails({ song, audioRef, runSocket }) {
    const [currentTime, setCurrentTime] = useState("00:00");
    const [totalTime, setTotalTime] = useState("00:00");
    const [totalSecond, setTotalSecond] = useState(0);
    const [currentSeconds, setCurrentSeconds] = useState(0);
    const [volume, setVolume] = useState(1);

    const safeMaxSeconds = Number.isFinite(totalSecond) && totalSecond > 0 ? totalSecond : 1;
    const safeCurrentSeconds = Math.min(currentSeconds, safeMaxSeconds);
    const sliderDisabled = !Number.isFinite(totalSecond) || totalSecond <= 0;

    useEffect(() => {
        const audio = audioRef.current;
        if (!audio) return;

        const handleLoadedMetadata = () => {
            setTotalTime(formatTime(audio.duration));
            setTotalSecond(audio.duration);
        };

        audio.addEventListener('loadedmetadata', handleLoadedMetadata);

        // Check if metadata is already loaded
        if (audio.readyState >= 1) {
            handleLoadedMetadata();
        }

        return () => {
            audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
        };
    }, []);

    useEffect(() => {
        if (!audioRef.current) return;
        const audio = audioRef.current;

        const handleTimeUpdate = () => {
            setCurrentTime(formatTime(audio.currentTime));
            setCurrentSeconds(audio.currentTime);
        };

        audio.addEventListener('timeupdate', handleTimeUpdate);

        // Clean up event listener
        return () => {
            audio.removeEventListener('timeupdate', handleTimeUpdate);
        };
    }, [!audioRef.current]); // Simplified dependency


    const handlePlayPause = () => {
        if (audioRef.current) {
            if (!runSocket()) return;
            if (audioRef.current.paused) return audioRef.current.play();
            return audioRef.current.pause();
        }
    };

    const handleSliderChange = (value) => {
        const nextValue = Array.isArray(value) ? value[0] : value;
        setCurrentSeconds(nextValue);
        setCurrentTime(formatTime(nextValue));
        if (audioRef.current) {
            audioRef.current.currentTime = nextValue;
        }
    };

    const handleVolumeChange = (value) => {
        const newVol = Array.isArray(value) ? value[0] : value;
        setVolume(newVol);
        if (audioRef.current) {
            audioRef.current.volume = newVol;
        }
    };

    function formatTime(seconds) {
        let minutes = Math.floor(seconds / 60);
        seconds = Math.floor(seconds % 60);
        minutes = (minutes < 10 ? "0" : "") + minutes;
        seconds = (seconds < 10 ? "0" : "") + seconds;
        return minutes + ":" + seconds;
    }


    // useEffect(() => {
    //     onLoadedMetadata();
    // },[audioRef?.current?.loadedmetadata, audioRef?.current?.duration != 0])

    return (
        <div className={styles.songDetails}>
            <Card
                isBlurred
                className={styles.songCard}
                shadow="lg"
            >
                <CardBody className={styles.cardBody}>
                    <div className={styles.stack}>
                        {/* Song info header */}
                        <div className={styles.headerRow}>
                            <Image
                                alt="Album cover"
                                className={styles.songThumbnail}
                                shadow="sm"
                                src={song.img}
                                radius="md"
                            />
                            <div className={styles.songMeta}>
                                <h1 className={styles.songTitleText}>{song.title}</h1>
                                <p className={styles.songArtistText}>{song.artist}</p>
                            </div>
                        </div>

                        {/* Progress slider */}
                        <div className={styles.playerControls}>
                            <Slider
                                aria-label="Music progress"
                                color="foreground"
                                size="sm"
                                step={0.1}
                                maxValue={safeMaxSeconds}
                                minValue={0}
                                value={safeCurrentSeconds}
                                onChange={handleSliderChange}
                                isDisabled={sliderDisabled}
                                className={styles.progressSlider}
                            />
                            <div className={styles.timeRow}>
                                <p className={styles.currentTimeText}>{currentTime}</p>
                                <p className={styles.totalTimeText}>{totalTime}</p>
                            </div>
                        </div>

                        {/* Controls Row */}
                        <div className={styles.controlsRow}>
                            {/* Volume Control */}
                            <div className={styles.volumeSection}>
                                <VolumeIcon className={styles.volumeIcon} size={20} />
                                <Slider
                                    aria-label="Volume"
                                    size="sm"
                                    color="foreground"
                                    step={0.01}
                                    maxValue={1}
                                    minValue={0}
                                    defaultValue={1}
                                    value={volume}
                                    onChange={handleVolumeChange}
                                    className={styles.volumeSlider}
                                />
                            </div>

                            {/* Play button */}
                            <div className={styles.playSection}>
                                <Button
                                    isIconOnly
                                    size="lg"
                                    color="primary"
                                    radius="full"
                                    variant="solid"
                                    onPress={handlePlayPause}
                                >
                                    {audioRef.current?.paused ? <PlayCircleIcon size={40} /> : <PauseCircleIcon size={40} />}
                                </Button>
                            </div>

                            {/* Spacer for balance */}
                            <div className={styles.controlsSpacer}></div>
                        </div>
                    </div>
                </CardBody>
            </Card>
        </div>
    );
}
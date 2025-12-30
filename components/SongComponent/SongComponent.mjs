'use client'
import { SongDetails } from "@/components/SongComponent/SongDetails/SongDetails";
import { LyricsRoller } from '@/components/SongComponent/LyricsRoller/LyricsRoller';
import { useState, useEffect } from 'react';
import styles from './SongComponent.module.css';
export function SongComponent({ className, song, audioRef, lyricsData, updateScore, runSocket, localScore}) {

    return (
        <div className={[styles.SongComponent, className].filter(Boolean).join(' ')}>
            <LyricsRoller lyricsData={lyricsData} audioRef={audioRef} updateScore={updateScore} localScore={localScore} />
            <SongDetails song={song} audioRef={audioRef} runSocket={runSocket} />
        </div>
    )
}

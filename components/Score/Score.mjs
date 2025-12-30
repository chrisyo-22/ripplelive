'use client'
import React from 'react';
import styles from './Score.module.css';
//score display
export function Score({ value }) {
    return (
        <div className={styles.scoreContainer}>
            <div className={styles.scoreLabel}>Your Score:</div>
            <div className={styles.scoreValue}>{value}</div>
        </div>
    );
};
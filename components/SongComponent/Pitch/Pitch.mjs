'use client'
import { useLayoutEffect, useState, useEffect, useRef } from 'react';
import styles from './Pitch.module.css'
export function Pitch({ audioRef, updateScore }) {
    let audioDataArray, micDataArray;
    const canvasRef = useRef(null);
    const audioInitializedRef = useRef(false);
    const micInitializedRef = useRef(false);
    const audioAnalyserRef = useRef(null);
    const micAnalyserRef = useRef(null);
    const micStreamRef = useRef(null);
    const audioContextRef = useRef(null);
    let score = 0;
    function initCanvas() {
        const parent = canvasRef.current.parentElement;
        canvasRef.current.width = parent.clientWidth;
        canvasRef.current.height = parent.clientHeight;
    }

    useLayoutEffect(() => {
        initCanvas();});

    useEffect(() => {
        const interval = setInterval(() => {
          if(!audioRef.current.paused) 
          updateScore(score);
        }, 6000); // 3s
        return () => clearInterval(interval); // Cleanup on unmount
    }, []);

    function getDominantFrequency(dataArray, sampleRate) {
        let maxVal = -1;
        let index = -1;
        for (let i = 0; i < dataArray.length; i++) {
            if (dataArray[i] > maxVal) {
                maxVal = dataArray[i];
                index = i;
            }
        }
        const nyquist = sampleRate / 2;
        const frequency = (nyquist / dataArray.length) * index;
        return { frequency, amplitude: maxVal };
    }
    function calculateScore(micDominant, audioDominant, threshold = 5, minAmplitudeThreshold = 2) {
        // scaling factor
        let amplitudeThreshold = audioDominant.amplitude * 0.5;
        amplitudeThreshold = Math.max(amplitudeThreshold, minAmplitudeThreshold);
        if (micDominant.amplitude > minAmplitudeThreshold) {
            // Calculate the difference in frequencies
            const diff = Math.abs(micDominant.frequency - audioDominant.frequency);
            // frequencies are within the threshold
            if (diff <= threshold) {
                const scoreFromDiff = (threshold - diff) / threshold;
                const amplitudeScore = (micDominant.amplitude - minAmplitudeThreshold) / (255 - minAmplitudeThreshold);
                return Math.round(scoreFromDiff * amplitudeScore);
            }
        }
        return 0;
    }

    function drawCanvas() {
        const canvasCtx = canvasRef.current.getContext("2d");
        canvasCtx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);

        if (audioAnalyserRef.current && audioInitializedRef.current) {
            audioAnalyserRef.current.getByteFrequencyData(audioDataArray);

            canvasCtx.fillStyle = '#78C5F7'; // Color for the audio playback visual
            drawVisual(audioDataArray, canvasCtx,);
        }

        if (micAnalyserRef.current && micInitializedRef.current && !audioRef.current.paused) {
            micAnalyserRef.current.getByteFrequencyData(micDataArray);

            canvasCtx.fillStyle = '#F77F78'; // Color for the microphone input visual
            drawVisual(micDataArray, canvasCtx);
        }

        if (audioDataArray && micDataArray && !audioRef.current.paused) {
            // Assume both the microphone and audio data are sampled at the same rate
            const audioContextSampleRate = audioContextRef.current.sampleRate;

            const micDominant = getDominantFrequency(micDataArray, audioContextSampleRate);
            const audioDominant = getDominantFrequency(audioDataArray, audioContextSampleRate);

            const currentScore = calculateScore(micDominant, audioDominant);

            // Only add is greater than zero
            if (currentScore > 0) {
                score += currentScore;
            }

        }


        requestAnimationFrame(drawCanvas);
    }

    function drawVisual(dataArray, canvasCtx) {
        const len = dataArray.length / 2.5;
        const barWidth = (canvasRef.current.width / len) / 2;

        for (let i = 0; i < len; i++) {
            const data = dataArray[i]; //it's Unsigned 8, < 256
            const barHeight = data / 255 * canvasRef.current.height / 1.5; //dividing by 255 normalizes the value to a range between 0 and 1. eg 127/255 =>  0.5* CanvasHeight => is half the height of the canvas
            const x_right = barWidth * i + canvasRef.current.width / 2;
            const x_left = canvasRef.current.width / 2 - (i + 1) * barWidth;
            const y = canvasRef.current.height - barHeight;
            canvasCtx.fillRect(x_left, y, barWidth - 3, barHeight);
            canvasCtx.fillRect(x_right, y, barWidth - 3, barHeight);
        }
    }

    async function initMicrophone() {
        if (micInitializedRef.current) return;

        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            micStreamRef.current = stream;
            const audioContext = audioContextRef.current || new AudioContext();
            audioContextRef.current = audioContext;
            const microphone = audioContext.createMediaStreamSource(stream);
            const analyserMic = audioContext.createAnalyser();
            microphone.connect(analyserMic);
            analyserMic.fftSize = 512;
            const bufferLengthMic = analyserMic.frequencyBinCount;
            micDataArray = new Uint8Array(bufferLengthMic);
            micAnalyserRef.current = analyserMic;
            micInitializedRef.current = true;
        } catch (error) {
            console.error('Could not initialize microphone', error);
        }
    }

    function initAudioContextAndDraw() {
        if (audioInitializedRef.current) return;

        const audioContext = new AudioContext();
        audioContextRef.current = audioContext;
        const source = audioContext.createMediaElementSource(audioRef.current);
        const analyser = audioContext.createAnalyser();
        source.connect(analyser);
        analyser.connect(audioContext.destination);
        analyser.fftSize = 512;
        const bufferLength = analyser.frequencyBinCount;
        audioDataArray = new Uint8Array(bufferLength);
        audioAnalyserRef.current = analyser;
        audioInitializedRef.current = true;
    }

    useEffect(() => {
        initCanvas();
        audioRef.current.onplay = () => {
            initAudioContextAndDraw();
            initMicrophone();
            drawCanvas();
        };
        return () => {
            micStreamRef.current?.getTracks().forEach(track => track.stop());
        };
    }, [audioRef]);

    return (
        <div className={styles.pitch}>
            <canvas ref={canvasRef} ></canvas>
        </div>
    );
}

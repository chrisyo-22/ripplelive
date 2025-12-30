'use client'
import styles from "./Background.module.css";

export default function Background(){

    return(
        
        
        <section className={styles.shootingStarContainer}>

            {/* the section is the background and the container*/}

            {/* the spans are the individual stars the move across the screen*/}
            <span className={`${styles.shootingOne} ${styles.shootingStar}`}></span>
            <span className={`${styles.shootingTwo} ${styles.shootingStar}`}></span>
            <span className={`${styles.shootingThree} ${styles.shootingStar}`}></span>
            <span className={`${styles.shootingFour} ${styles.shootingStar}`}></span>
            <span className={`${styles.shootingFive} ${styles.shootingStar}`}></span>
            <span className={`${styles.shootingSix} ${styles.shootingStar}`}></span>
            <span className={`${styles.shootingSeven} ${styles.shootingStar}`}></span>
            <span className={`${styles.shootingEight} ${styles.shootingStar}`}></span>
            <span className={`${styles.shootingNine} ${styles.shootingStar}`}></span>
            <span className={`${styles.shootingTen} ${styles.shootingStar}`}></span>
        </section>
        
    )
}
//using the time data, find the current lyrics data
//example of a line of lyrics: [00:02.47]And the cards all fold
export function findCurrentLyricsIndex(currTime, lyricsData){
    for(let i = 0; i < lyricsData.length; i++){
        if(currTime < lyricsData[i].time){
            return i-1;
        }
    }
    //if time exceed the lyrics timer. No more lyrics to display
    return lyricsData.length-1;
}
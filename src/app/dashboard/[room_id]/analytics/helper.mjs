'use client'
function converToTime(timeStr){
    let  parts = timeStr.split(':');
    let total_time = (+parts[0] * 60) + (+parts[1]);
    return total_time;
}

export function parseLyrics(rawLyrics) {
    let lines = rawLyrics.split('\n');
    let result = [];
    for(let i = 0; i<lines.length; i++){
        let str = lines[i]
        let parts = str.split(']');
        let words = parts[1];
        let obj= {
            time: converToTime(parts[0].substring(1)),
            words: words,
        }
        result.push(obj);
        //console.log(obj);
    }
    return result;
}


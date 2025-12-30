'use client'
import { useEffect, useRef, useState } from 'react';
export function FaceFilter({ filter, canvasRef, videoRef, cleanCall}) {

  //set rerender is used so that the facial effects can be constantly rerendered
  //a possible improvement if we had more time 
  //might be to add a frame rate lock on rerendering, so that it does not eat up system
  //resources.
  const [rerender, setRerender] = useState(true);
  const cleaned = useRef(true);
  function finishCleaning(){
    cleaned.current = true;
    setRerender(!rerender);
  }
  useEffect(() => {
    if(cleaned.current) {
      cleaned.current = false;
      return filter.runEffect(canvasRef, videoRef, cleanCall, finishCleaning);
    }
  }, [filter, rerender]);
  return null;
}

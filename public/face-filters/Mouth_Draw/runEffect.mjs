'use client'
import { JEELIZFACEFILTER, NN_4EXPR } from 'facefilter';
import { JeelizCanvas2DHelper } from '../face-helper/JeelizCanvas2DHelper';
export function runEffect(canvasRef, videoRef, cleanCall, finishCleaning){
  let CVD;
  JEELIZFACEFILTER.init({
    canvas: canvasRef.current,
    NNC: NN_4EXPR,
    videoSettings: {
      videoElement: videoRef.current
    },
    callbackReady: function (errCode, spec) {
      if (errCode) {
        console.log('AN ERROR HAPPENS. SORRY BRO :( . ERR =', errCode);
        return;
      }
      CVD = JeelizCanvas2DHelper(spec);
      CVD.ctx.fillStyle = "yellow";
    },
    callbackTrack: function(detectState){
      if (detectState.detected > 0.1){
        const faceCoo = CVD.getCoordinates(detectState);
        if(detectState.expressions[0] > 0.9){
          CVD.ctx.fillRect(faceCoo.x+faceCoo.w/2, faceCoo.y , 4, 4);
        }
        CVD.update_canvasTexture();
      }
      CVD.draw();
    }
  });
  return () => {
    JEELIZFACEFILTER.destroy().then(()=>{
      cleanCall().then(() => {
        finishCleaning();
      });
    });
  }
}
'use client'
import { JEELIZFACEFILTER, NN_DEFAULT } from 'facefilter';
import { JeelizCanvas2DHelper } from '../face-helper/JeelizCanvas2DHelper';
export function runEffect(canvasRef, videoRef, cleanCall, finishCleaning){
  let img = new Image();
  img.src = "/face-filters/Glasses/glasses.png";
  let CVD;
  JEELIZFACEFILTER.init({
    canvas: canvasRef.current,
    NNC: NN_DEFAULT,
    videoSettings: {
      videoElement: videoRef.current
    },
    callbackReady: function (errCode, spec) {
      if (errCode) {
        console.log('AN ERROR HAPPENS. SORRY BRO :( . ERR =', errCode);
        return;
      }
      CVD = JeelizCanvas2DHelper(spec);
    },
    callbackTrack: function(detectState){
      if (detectState.detected > 0.6){
        // draw a border around the face:
        const faceCoo = CVD.getCoordinates(detectState);
        CVD.ctx.clearRect(0, 0, CVD.canvas.width, CVD.canvas.height);
        CVD.ctx.save();
        CVD.ctx.translate(faceCoo.x + faceCoo.w / 2, faceCoo.y + faceCoo.h / 2);
        CVD.ctx.rotate(detectState.rz);
        CVD.ctx.scale(1, -1);
        CVD.ctx.drawImage(img, -faceCoo.w + 0.5 * faceCoo.w, -faceCoo.h + 0.4 * faceCoo.h,  faceCoo.w,  faceCoo.h);
        CVD.ctx.restore();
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
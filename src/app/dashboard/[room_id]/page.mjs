'use client'
import styles from './room_detail.module.css';
import { useState, useEffect, useRef, use } from 'react';
import { Chat } from "@/components/Chat/Chat";
import { songDetails } from '@/public/songDetails.mjs';
import { parseLyrics } from './analytics/helper.mjs'
import { Camera } from '@/components/Camera/Camera.mjs'
import { facialEffects } from '@/public/face-filters/filterDetails.mjs';
import { SongComponent } from '@/components/SongComponent/SongComponent.mjs'
import { Notification } from '@/components/Notification/Notification.mjs';
import { Button, Switch, Card, CardHeader, Avatar } from '@heroui/react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Rank } from "@/components/Rank/Rank";
import { Select, SelectItem } from "@heroui/react";
import { FaceFilter } from '@/components/FaceFilter/FaceFilter.mjs';
import { DataChannelManager, getGuestName } from '@/utils/dataChannel.mjs';

export default function Page({ params }) {
  const { room_id } = use(params);
  const audioRef = useRef(null);
  const router = useRouter();
  const searchParams = useSearchParams();
  const hostPeerId = searchParams?.get('host') || null;
  const isCreatingRoom = !hostPeerId;
  const [lyrics, setLyrics] = useState(null);
  const [memberStream, setMemberStream] = useState([]);
  const [members, setMembers] = useState([]);
  const [isMuted, setIsMuted] = useState(false);
  const [chatMsg, setChat] = useState([]);
  const [score, setScore] = useState(0);
  const [stream, setStream] = useState(null);
  const [isOwner, setIsOwner] = useState(false);
  const [SelectedSong, setSelectedSong] = useState("");
  const [currentSong, setCurrentSong] = useState(songDetails[0]);
  const [selectedEffect, setSelectedEffect] = useState(facialEffects[0]);
  const localMusic = useRef(songDetails[0].location);
  const cameraCanvas = useRef();
  const cameraContext = useRef();
  const localDraw = useRef(true);
  const canvasRef = useRef();
  const videoRef = useRef();
  const localStream = useRef();
  const localOwner = useRef(false);
  const localUser = useRef();
  const localScore = useRef(0);
  const [error, setError] = useState();
  const localErrorFunc = useRef();
  const [currentTime, setCurrentTime] = useState("00:00");
  const dataChannelRef = useRef(null);

  function formatTime(seconds) {
    let minutes = Math.floor(seconds / 60);
    seconds = Math.floor(seconds % 60);
    minutes = (minutes < 10 ? "0" : "") + minutes;
    seconds = (seconds < 10 ? "0" : "") + seconds;
    return minutes + ":" + seconds;
  }

  async function redraw(){
    if(localDraw.current){
      cameraContext.current.drawImage(videoRef.current, 0, 0, 160, 120);
      requestAnimationFrame(redraw);
    }
  }

  async function drawFilter(){
    if(!localDraw.current){
      cameraContext.current.drawImage(canvasRef.current, 0, 0, 160, 120);
      requestAnimationFrame(drawFilter);
    }
  }

  const restoreCamera = async () => {
    if (typeof window !== 'undefined'){
      const costStream = await navigator.mediaDevices.getUserMedia({video: true, audio: false});
      videoRef.current.srcObject = costStream;
    }
  }

  const setFilter = async (filter) => {
    if(!filter) return;
    const filterObj = facialEffects.find((e) => e.value === filter);
    localDraw.current = filterObj === facialEffects[0];
    if(filterObj === facialEffects[0]) redraw();
    else drawFilter();
    setSelectedEffect(filterObj);
  };

  const handleSelectChange = (event) => {
    setSelectedSong(event.target.value);
  };

  const setMute = () => {
    if (!localStream.current) return;
    setIsMuted(!isMuted);
    const audioTrack = localStream.current.getAudioTracks()[0];
    if (audioTrack) {
      audioTrack.enabled = !audioTrack.enabled;
    }
  };

  const submitMsg = (msg) => {
    if (dataChannelRef.current) {
      dataChannelRef.current.sendChat(msg);
    }
  }
  useEffect(() => {
    setCurrentTime(formatTime(audioRef.current.currentTime));
  }, [audioRef.current?.currentTime]);
  useEffect(() => {
    if (dataChannelRef.current && audioRef.current) {
      dataChannelRef.current.sendScore(score, currentTime);
    }
  }, [score]);

  const playbackSocket = () => {
    if (!localOwner.current) return false;
    if (dataChannelRef.current) {
      dataChannelRef.current.togglePlay(!audioRef.current.paused);
    }
    return true;
  }

  function processLoad(){
    audioRef.current.removeEventListener("loadeddata", processLoad);
    return audioRef.current.play();
  }

  // Initialize data channel and media
  useEffect(() => {
    const guestName = getGuestName();
    localUser.current = guestName;

    const callbacks = {
      onReady: async (data) => {
        try {
          // In this app, ownership is determined by whether you created the room link.
          // If you joined via ?host=..., you should start as non-owner and connect to the host.
          localOwner.current = isCreatingRoom;
          setIsOwner(isCreatingRoom);
          setMembers([{ id: data.id, user: data.user, owner: isCreatingRoom, score: 0, playback: '00:00' }]);

          // If you created the room, stamp your peerId into the URL so it can be shared.
          if (typeof window !== 'undefined' && isCreatingRoom) {
            const nextUrl = `/dashboard/${room_id}?host=${encodeURIComponent(data.id)}`;
            router.replace(nextUrl);
          }

          let camera;
          if (typeof window !== 'undefined') {
            camera = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
          }
          videoRef.current.srcObject = camera;
          const newStream = cameraCanvas.current.captureStream();
          cameraContext.current = cameraCanvas.current.getContext('2d');
          newStream.addTrack(camera.getAudioTracks()[0]);
          redraw();
          localStream.current = newStream;
          setStream(newStream);
          dataChannelRef.current.setLocalStream(newStream);

          if (!isCreatingRoom) {
            dataChannelRef.current.requestTimeSync();
          }

          setChat(oldChat => [...oldChat, { announce: true, content: `Welcome to room ${room_id}!` }]);
        } catch (error) {
          console.error("Error accessing media devices:", error);
          setError("Failed to fetch media! You either do not have a camera + mic or didn't give permission!");
          localErrorFunc.current = () => { router.replace('/dashboard'); }
          if (dataChannelRef.current) { dataChannelRef.current.destroy(); }
        }
      },

      onMemberJoin: (data) => {
        if (data.memberList) {
          setMembers(data.memberList);
        } else {
          setMembers(prevMembers => {
            const exists = prevMembers.find(m => m.id === data.peerId);
            if (exists) return prevMembers;
            return [...prevMembers, { id: data.peerId, user: data.user, owner: false, score: 0, playback: '00:00' }];
          });
          setChat(oldChat => [...oldChat, { announce: true, content: `${data.user} has joined the room!` }]);
        }
      },

      onMemberLeave: (data) => {
        setChat(oldChat => [...oldChat, { announce: true, content: `${data.user} has left the room!` }]);
        setMembers(members => members.filter(member => member.id !== data.peerId));
        setMemberStream(memberStream => memberStream.filter(member => member.id !== data.peerId));
      },

      onChat: (data) => { setChat(prevChats => [...prevChats, data]); },

      onPlaySync: (data) => {
        if (data.song) {
          setCurrentSong(songDetails.find(song => song.location === data.song) || songDetails[0]);
          setScore(0);
          localScore.current = 0;
          localMusic.current = data.song;
          audioRef.current.src = data.song;
          audioRef.current.currentTime = data.time || 0;
          if (data.playing) {
            audioRef.current.addEventListener('loadeddata', processLoad);
            audioRef.current.load();
          }
          if (data.reset) {
            setChat(oldChat => [...oldChat, { announce: true, content: `Room Owner has changed song!` }]);
          }
        } else if (typeof data.playing !== 'undefined') {
          if (data.playing === !audioRef.current.paused) return;
          setChat(oldChat => [...oldChat, { announce: true, content: `Room Owner is ${data.playing ? 'playing' : 'pausing'} the song!` }]);
          if (data.playing) return audioRef.current.play();
          return audioRef.current.pause();
        }
      },

      onScore: (data) => {
        setMembers(members => members.map(member => {
          if (member.id === data.peerId) return { ...member, score: data.score, playback: data.playback };
          return member;
        }));
        if (data.playback === "Finished") {
          setChat(oldChat => [...oldChat, { announce: true, content: `${data.user} has finished the song!` }]);
        }
      },

      onSongChange: (data) => {
        const songObj = songDetails.find(song => song.location === data.song);
        if (songObj) {
          setCurrentSong(songObj);
          setScore(0);
          localScore.current = 0;
          localMusic.current = data.song;
          audioRef.current.src = data.song;
          setChat(oldChat => [...oldChat, { announce: true, content: `Room Owner has changed song!` }]);
        }
      },

      onOwnerTransfer: (data) => {
        setMembers(prevMembers => prevMembers.map(member => {
          if (member.id === data.ownerId) return { ...member, owner: true };
          return { ...member, owner: false };
        }));
        localOwner.current = data.isOwner;
        setIsOwner(data.isOwner);
        if (data.isOwner) {
          setChat(oldChat => [...oldChat, { announce: true, content: `You are now the room owner!` }]);
        }
      },

      onSyncRequest: (peerId) => {
        if (localOwner.current && dataChannelRef.current) {
          dataChannelRef.current.sendSyncResponse(peerId, audioRef.current.currentTime, !audioRef.current.paused, localMusic.current);
        }
      },

      onStream: (data) => {
        setMemberStream(listmembers => {
          let memberFound = false;
          const updatedMembers = listmembers.map(member => {
            if (member.id === data.peerId) { memberFound = true; return { ...member, user: data.user, content: data.stream }; }
            return member;
          });
          if (!memberFound) { updatedMembers.push({ user: data.user, id: data.peerId, content: data.stream }); }
          return updatedMembers;
        });
      },

      onError: (msg) => { setError(msg); localErrorFunc.current = () => { router.replace('/dashboard'); } }
    };

    const dataChannel = new DataChannelManager(room_id, guestName, callbacks);
    dataChannelRef.current = dataChannel;

    dataChannel.init().then(() => {
      console.log('Data channel initialized');

      // If we joined via an invite link, connect to the host's peerId.
      if (hostPeerId) {
        // Align manager state with expected role until ownerTransfer arrives.
        dataChannel.isOwner = false;
        dataChannel.ownerId = hostPeerId;
        const selfMember = dataChannel.members.get(dataChannel.peerId);
        if (selfMember) selfMember.isOwner = false;

        dataChannel.joinRoom(hostPeerId).catch(() => {
          setError('Could not connect to the room host. Ask them to re-copy the invite link.');
          localErrorFunc.current = () => { router.replace('/dashboard'); }
        });
      }
    }).catch((err) => {
      console.error('Failed to initialize data channel:', err);
      setError('Failed to connect to room. Please try again.');
      localErrorFunc.current = () => { router.replace('/dashboard'); }
    });

    audioRef.current.addEventListener("ended", () => {
      if (dataChannelRef.current) { dataChannelRef.current.sendScore(localScore.current, "Finished"); }
    });

    return () => { if (dataChannelRef.current) { dataChannelRef.current.destroy(); } };
  }, []);

  //Initialize lyrics
  useEffect(() => {
    //getParseLyriccs
    const parsedLyrics = parseLyrics(currentSong.lyrics);
    setLyrics(parsedLyrics);
  }, [])

  //Re-Initialize song details and lyrics
  useEffect(() => {
    //getParseLyriccs
    const parsedLyrics = parseLyrics(currentSong.lyrics);
    setLyrics(parsedLyrics);
    if (audioRef.current) {
      audioRef.current.load();
    }
  }, [currentSong]);

  const handleSongChange = () => {
    if(SelectedSong && localOwner.current){
      const songObj = songDetails.find(song => song.title === SelectedSong);
      setCurrentSong(songObj);
      setScore(0);
      localScore.current = 0;
      localMusic.current = songObj.location;
      audioRef.current.src = songObj.location;
      if(localOwner.current && dataChannelRef.current) {
        dataChannelRef.current.sendSongChange(songObj.location);
      }
    }
  };

  const copyId = () => {
    if (typeof window !== 'undefined'){
      // Copy full invite link (includes the host peerId in ?host=...)
      navigator.clipboard.writeText(window.location.href);
    }
  };

  const handleExitRoom = () => {
    window.location.replace(window.location.origin + "/dashboard");
  };

  return (
    <div>
      {error && <Notification message={error} callback={localErrorFunc.current}></Notification>}
      <>
        <video ref={videoRef} width="160px" height="120px" className={styles.videoHidden} autoPlay playsInline muted></video>
        <canvas ref={canvasRef} width="160px" height="120px" hidden></canvas>
        <canvas ref={cameraCanvas} width="160px" height="120px" hidden></canvas>
        {selectedEffect !== facialEffects[0] && <FaceFilter canvasRef={canvasRef} videoRef={videoRef} filter={selectedEffect} cleanCall={restoreCamera}></FaceFilter>}
      </>
      <audio src={songDetails[0].location} ref={audioRef} controls preload="metadata" className='hidden'/>

      <div className={styles.camera}>
        <div className={styles.cameraColumn}>
          <Camera members={memberStream} stream={stream} selectEffect={setFilter}/>
        </div>
      </div>
      <div className={styles.main_content}>
      
        <SongComponent className={styles.SongComponent} song={currentSong} audioRef={audioRef} lyricsData={lyrics} updateScore={setScore} runSocket={playbackSocket} localScore={localScore} />
        
        <div className={styles.side_container}>
        <Button className="z-10 font-semibold text-white bg-secondary hover:bg-secondary/80 mb-2" onClick={handleExitRoom} size="lg" radius="lg">{"Leave Room"}
        </Button> 
        <Card className="bg-content1/70 backdrop-blur-md border-small border-divider" shadow="sm">
          <CardHeader>
            <div className="flex justify-between w-full items-center gap-2">
              <div className="flex flex-col overflow-hidden">
                <p className="text-tiny uppercase font-bold text-default-500">Room ID: </p>
                <div className="text-small font-bold text-foreground truncate">{room_id}</div>
              </div>
              <Button isIconOnly radius='full' size='md' onClick={copyId} variant="flat" color="primary">
              <Avatar color="primary"
                size="sm"
                radius="full"
                src="/paste.png"
                className="w-4 h-4"
              />
            </Button>
            </div>
          </CardHeader>
        </Card>
          <Rank members={members} score={score} playback={currentTime} isOwner={isOwner} />
          <Chat chatMsg={chatMsg} submitMsg={submitMsg} user={localUser.current} />
          <Card className="p-4 bg-content1/70 backdrop-blur-md border-small border-divider w-full" shadow="sm">
            <div className="flex flex-col gap-4">
              <Switch isSelected={isMuted} onValueChange={setMute} isDisabled={!stream} classNames={{ label: "text-foreground" }}>
                Muted
              </Switch>
            
            {
            localOwner.current && <>
            <Select
              label="Select a song to Sing!"
              placeholder="Select a song"
              labelPlacement="outside"
              size="lg"
              radius="lg"
              className="max-w-xs"
              variant="bordered"
              classNames={{
                label: "text-foreground",
                trigger: "bg-content1/50 border-divider data-[hover=true]:bg-content1/80",
                value: "text-foreground",
              }}
              popoverProps={{
                classNames: {
                  base: "before:bg-default-200",
                  content: "p-0 border-small border-divider bg-content1 text-foreground",
                },
              }}
              disableSelectorIconRotation
              onChange={handleSelectChange} // Binding the onChange handler
            >
              {songDetails.map((song) => (
                <SelectItem
                  key={song.title}
                  textValue={song.title}
                  value={song.title}
                  className="text-foreground"
                >
                  {song.title}
                </SelectItem>
              ))}
            </Select>
            <Button
              aria-label="Open"
              onPress={handleSongChange}
              isDisabled={!SelectedSong && localOwner.current}
              color="primary"
              variant="solid"
              size="lg"
              radius="lg"
              className="font-bold w-full"
            >
              Play This Song
            </Button>
            </>
            }
            </div>
          </Card>
        </div>

      </div>

    </div>
  );
}
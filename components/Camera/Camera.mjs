'use client'
import React, { memo } from 'react';
import { SelfCam } from './SelfCam/SelfCam.mjs';
import { GroupCam } from './GroupCam/GroupCam.mjs';
const MemoizedCamera = memo(GroupCam);

//intermediate function/react component for organization
export function Camera({ members, stream, selectEffect }) {
  return (
    <div>
      <SelfCam stream={stream} selectEffect={selectEffect}/>
      <MemoizedCamera members={members}/>
    </div>
  );
}



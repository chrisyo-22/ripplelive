'use client'
import React from 'react';
import styles from './Rank.module.css';
import { useEffect, useRef, useState } from 'react';
import { Listbox, ListboxItem, Avatar, Card, CardHeader, CardBody } from "@heroui/react";

//this class adds the score and ranking of each user in the room on the right side, above chat
//members is the list of members in the room, score is the user's score
//playback is the current time into the song
//isOwner checks if it is owner of the room,
export function Rank({ members, score, playback, isOwner}) {
  // members = {id:1, user: "Tony Allen"}
  const [filterMembers, setFilterMembers] = useState([null]);


  useEffect(() => {
     setFilterMembers(members);
  }, [members]);


  return (
    <Card className="w-full max-h-[300px] bg-content1/70 backdrop-blur-md border-small border-divider" shadow="sm">
      <CardHeader className="pb-2 pt-4 px-4 flex-col items-start">
        <h4 className="font-bold text-large text-foreground">Ranking</h4>
      </CardHeader>
      <CardBody className="py-2 px-2">
        <Listbox
          aria-label="Ranking List"
          variant="flat"
          classNames={{
            list: "gap-2",
          }}
        >
          <ListboxItem key="self" textValue="You" className="bg-default-100/50 data-[hover=true]:bg-default-200/50">
            <div className="flex gap-2 items-center">
              <Avatar 
                showFallback 
                className="flex-shrink-0" 
                size="sm" 
                name="You" 
                color={isOwner ? "warning" : "secondary"}
              />
              <div className="flex flex-col">
                <span className="text-small text-foreground font-bold">You</span>
                <div className="flex gap-2 text-tiny text-default-500">
                  <span>Score: {score}</span>
                  <span>Time: {playback}</span>
                </div>
              </div>
            </div>
          </ListboxItem>
          {filterMembers.map((member) => {
             if (!member || member.id === 'self') return null; 
             // Simple de-duplication if needed, but we'll just render what's there.
             // If the user appears in members, they will appear again. 
             // Ideally we filter out the local user from this list if we show "Self" separately.
             // But without ID check, we can't. We'll leave it as is for now (matching original behavior).
             return (
                <ListboxItem key={member.id || Math.random()} textValue={member.user} className="data-[hover=true]:bg-default-100/50">
                  <div className="flex gap-2 items-center">
                    <Avatar 
                      showFallback 
                      alt={member.user} 
                      className="flex-shrink-0" 
                      size="sm" 
                      name={member.user} 
                      color={member.owner ? "warning" : "default"}
                    />
                    <div className="flex flex-col">
                      <span className="text-small text-foreground">{member.user}</span>
                      <div className="flex gap-2 text-tiny text-default-500">
                        <span>Score: {member.score}</span>
                        <span>Time: {member.playback}</span>
                      </div>
                    </div>
                  </div>
                </ListboxItem>
             );
          })}
        </Listbox>
      </CardBody>
    </Card>
  );
}

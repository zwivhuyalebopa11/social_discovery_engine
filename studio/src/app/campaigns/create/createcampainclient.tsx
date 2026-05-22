"use client";

import {useSearchParams} from "next/navigation";

export default function CreateCampaignClient() {
  const searchParams = useSearchParams();
  const cloneFrom = searchParams.get('cloneFrom')
  const creatorId = searchParams.get("creatorId");
  const postId = searchParams.get("postId");

  return (
    <div>
    
      <h1>Create Campaign</h1>
      <p>Creator ID: {creatorId}</p>
      <p>Post ID: {postId}</p>

    </div>
    
  );
}
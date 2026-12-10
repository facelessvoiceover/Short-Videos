# media/ — hosting inbox for new videos

Short-Videos is public, so jsDelivr can serve a new video straight from here:

    https://cdn.jsdelivr.net/gh/facelessvoiceover/Short-Videos@<full commit sha>/media/<id>.mp4

- The producer commits the hosting copy (at most 18.5 MB) as `media/<id>.mp4` and links to that commit sha.
- Once a part is posted on Instagram and uploaded to YouTube (both cells in `posts/QUEUE.md`), the next run of the
  producer task (step 4a) copies the file to `main` of `facelessvoiceover/short-videos-media` and removes it from
  here, so this folder only holds videos that are still waiting to go out.
- The sha-pinned link keeps working after the removal (the commit stays in history), so the TikTok
  download link in `posts/QUEUE.md` stays valid.
- Never rewrite history of this repo: queued posts hold links with these shas.

# Doodh Patti hero footage

Place an original or licensed edit here as `doodh-patti.mp4` and restart Vite or rebuild. The homepage seeks to a frame based on scroll position and holds that frame when scrolling stops. Frame the action to the right of center for the text overlay. A continuous 15-second take would line up with the captions as follows:

| Time | Action |
| --- | --- |
| 0–3 s | Start on an empty pot. Milk falls from above and pools in the pot. |
| 3–6 s | Leaves and cardamom fall into the milk. |
| 6–9 s | Chai bubbles over the flame. |
| 9–12 s | A hand lifts the pot by its handle. The camera pulls back to reveal an empty glass and strainer. |
| 12–15 s | The pot tilts, chai passes through the strainer, and the liquid rises in the glass. End on the full glass. |

For smooth seeking, encode with frequent keyframes. This sample FFmpeg command removes audio and limits the maximum time between keyframes to about one quarter second at 30 fps.

```bash
ffmpeg -i chai-master.mov -an -vf "scale=1280:-2,fps=30" -c:v libx264 \
  -pix_fmt yuv420p -crf 20 -g 8 -movflags +faststart footage/doodh-patti.mp4
```

The homepage uses the existing illustrated sequence if footage is absent. Visitors who prefer reduced motion see the staged backgrounds.

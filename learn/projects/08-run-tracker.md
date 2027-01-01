# A Tracker for Your Runs
track: Mobile
level: hard
hours: 35
skills: location, battery, permissions, maps
Record a run with the screen off, show it on a map, and leave some of the battery.
---
Here the phone itself is the subject: sensors, permissions and a system that likes to end your app.

**Not part of it:** friends, ranks and a server.

**In an interview, you can talk about** exact or cheap locations, what you do when the system ends the app after 20 minutes, and why you ask for a permission only when it's needed.
## ask: Ask politely
read: apps-without-a-connection
solve: may-i-use-the-camera
- [ ] The permission is asked for when a run begins, with a sentence that says why
- [ ] After a "no", the app still works and says what is missing
- [ ] It asks for no more than it needs
## record: Record
solve: steps-since-midnight, the-life-of-a-screen
- [ ] A run of 30 minutes is complete with the screen off and another app open
- [ ] Each point is saved at once, so a crash costs at most a few seconds
- [ ] People see all the time that recording is on, and can stop it
> hint: On Android, this needs a foreground service with a notification. On iOS, it needs the background mode for locations.
## clean: Wrong points
solve: smooth-the-sensor-readings
- [ ] Jumps are found and left out, such as 200 meters in one second
- [ ] Waiting at a traffic light doesn't add to the distance
- [ ] Distance and pace are computed in a part without a screen, with tests
> hint: Record one run and keep it as a file. From then on, you can test at your desk.
## map: The map
solve: pictures-in-little-memory, sixteen-milliseconds
- [ ] A run with 5,000 points is drawn without stuttering
- [ ] The list shows a small picture of each run, and scrolls well
- [ ] Without a connection, the line is still there, just without streets
## battery: The battery
- [ ] You have measured how much an hour takes, with exact and with cheap locations
- [ ] The app uses less when nobody moves
- [ ] The README has both numbers, and what you chose

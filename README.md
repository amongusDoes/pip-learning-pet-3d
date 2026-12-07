# Pip, a 3D pet that learns

A small 3D pet with its own tiny brain. Nothing about its behavior is scripted: it starts out stumbling around randomly and learns what to do from experience.

## Play
Open `index.html` in a browser (or the GitHub Pages link, if enabled). Works on phones.

- **Tap the ground** to drop food
- **Drag** to rotate the camera
- 👍 / 👎 praise or scold Pip (a reward signal for the brain)
- ⏩ speeds up time so it learns faster
- 🧠↺ wipes the brain and starts over

Pip's brain is saved in your browser (localStorage), so it keeps what it learned.

## How it works
- **Senses (14 numbers):** direction and distance to food and to the nearest object, hunger, speed, wall ahead, direction to the arena center, airborne, touching something.
- **Brain:** a 14-24-3 neural network (actor-critic) trained online with TD(0) policy gradient, written from scratch in JS.
- **Actions:** only three motor outputs: move forward/back, turn, jump. Pushing objects and eating happen through physics and contact.
- **Drives (reward):** eating when hungry, getting closer to food when hungry, curiosity for places it has not visited, a small cost for effort, a penalty for bumping walls, plus your praise/scold.
- Leg swing, head look and tail wag are only animation driven by what the brain does.

Expect aimless wandering at first. Within a few minutes (use ⏩) it starts heading for food.

Built with [three.js](https://threejs.org/) r128 from cdnjs. No other dependencies.

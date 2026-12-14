// Keyboard turns: WASD/arrows move one turn, 1-4 answer an encounter,
// E shouts for an echo, R starts a new seed, Enter retries after an ending.
const MOVES = {
  w: [0, -1], arrowup: [0, -1], s: [0, 1], arrowdown: [0, 1],
  a: [-1, 0], arrowleft: [-1, 0], d: [1, 0], arrowright: [1, 0],
};

export function bindKeys(handlers) {
  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (MOVES[key]) { event.preventDefault(); handlers.move(...MOVES[key]); }
    else if (["1", "2", "3", "4"].includes(key)) handlers.choose(Number(key) - 1);
    else if (key === "e") handlers.shout();
    else if (key === "r") handlers.newSeed();
    else if (key === "enter") handlers.retry();
  });
}

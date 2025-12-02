# One Piece Game

this is a game i made for my web development class. its a turn based game where you pick one piece characters and try to beat your friend.

## how to run

open terminal and type:
```
python -m http.server 8000
```

then go to http://localhost:8000 in your browser

## how to play

1. enter your names
2. click start
3. you get a random character each turn
4. drag it to a role or use arrow keys and press enter
5. each role gives different power boost
6. fill all 7 spots
7. whoever has more power wins

## roles

- Captain = 1.5x power
- Vice Captain = 1.3x power  
- Tank = 1.2x power
- Assassin = 1.2x power
- Support 1 = 1.0x power
- Support 2 = 1.0x power
- Traitor = 0.8x power

## controls

- Arrow keys = move between slots
- Enter = place character
- R = restart game
- B = reroll (only 1 time)
- C = swap character (only 1 time)

## files

- index.html = main game
- script.js = game code
- canvas-effects.js = canvas animations
- characters.js = all the characters
- styles-onepiece.css = makes it look cool
- Characters Images/ = character pictures

## what i used

html5 canvas for animations and effects. also regular html css and javascript for the game. no frameworks. learned canvas from mdn and drag and drop from w3schools.

## notes

there are like 70 characters in the game. i got the images from google. if some dont load it uses a backup avatar thing.

the game has sounds too using web audio api which was kinda hard to figure out but youtube helped.

press R anytime to restart

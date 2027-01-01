
/*

? ▐▘▘           ▌      ▘
? ▜▘▌▛▘█▌▌▌▌▛▌▛▘▙▘▛▘   ▌▛▘
? ▐ ▌▌ ▙▖▚▚▘▙▌▌ ▛▖▄▌▗  ▌▄▌
?                     ▙▌

Adds fireworks to your website when the new year begins!

ORIGIN: https://codeberg.org/foxeddev/fireworks.js

*/


function isNewYears() {
    let date = new Date();
    return date.getMonth() === 11 && (date.getDate() === 30 || date.getDate() === 31) || date.getMonth() === 0 && date.getDate() === 1;
}

function getRandomFireworkColor() {
    const colors = [
        "#ffee00",
        "#ffa200",
        "#ff0000",
        "#0011ff",
        "#00ffd5",
        "#00fbff",
    ];

    return colors[Math.floor(Math.random() * colors.length)];
}


document.addEventListener('loading-finish', () => {
    if (isNewYears() || document.body.getAttribute('data-always-fireworks')) {
        class PhysicsThing {
            constructor(x, y, motionX, motionY, maxAge) {
                this.x = x;
                this.y = y;
                this.speed = 1;
                this.motionX = motionX;
                this.motionY = motionY;
                this.gravity = 3;
                this.maxAge = Math.floor(maxAge);
                this.age = 0;
            }

            scroll = document.documentElement.scrollTop;

            update(delta_t) {
                this.x += this.motionX * this.speed * delta_t;
                this.y += this.motionY * this.speed * delta_t;
                this.y += this.gravity * this.speed * delta_t;
                this.gravity *= 1.02 ** delta_t;
                this.motionX /= (1 + this.speed * 0.04) ** delta_t;
                this.motionY /= (1 + this.speed * 0.04) ** delta_t;

                this.age += delta_t;
            }

            render() {
                const curr_scroll = document.documentElement.scrollTop;
                const delta_scroll = curr_scroll - this.scroll;
                this.scroll = curr_scroll;

                this.y -= delta_scroll;
            }
        }

        class Spark extends PhysicsThing {
            constructor(x, y, motionX, motionY, maxAge, size, color, blinkInterval) {
                super(x, y, motionX, motionY, maxAge);

                this.size = size;
                this.color = color;
                this.visible = true;
                this.blinkInterval = blinkInterval;
                this.blinkTimer = 0;
            }

            update(delta_t) {
                super.update(delta_t);

                if (this.blinkTimer >= this.blinkInterval) {
                    this.visible = !this.visible;
                    this.blinkTimer = 0;
                }
                this.blinkTimer += delta_t;
            }

            render() {
                if (!this.visible) return;

                super.render();

                let mixPercentage, mixColor;
                const ageFraction = this.age / this.maxAge;

                if (ageFraction < 0.5) {
                    mixPercentage = ageFraction * 200;
                    if (window.matchMedia("(prefers-color-scheme: light)").matches) {
                        mixColor = "black";
                    } else {
                        mixColor = "white";
                    }
                } else {
                    mixPercentage = 200 - ageFraction * 200;
                    mixColor = "transparent";
                }

                mixPercentage = Math.floor(mixPercentage);

                const computedColor = `color-mix(in srgb, ${this.color} ${mixPercentage}%, ${mixColor})`;

                context.fillStyle = computedColor;
                context.beginPath();
                context.ellipse(this.x, this.y, this.size, this.size, 0, Math.PI * 2, 0);
                context.fill();
            }
        }

        class SparkEmitter extends PhysicsThing {
            constructor(x, y, motionX, motionY, maxAge, color, blinkInterval) {
                super(x, y, motionX, motionY, maxAge);

                this.color = color;
                this.blinkInterval = blinkInterval;
            }

            emitSpark() {
                things.push(
                    new Spark(
                        this.x + Math.random() * this.motionX,
                        this.y + Math.random() * this.motionY,
                        Math.random() * 2 - 1 + Math.random() * this.motionX,
                        Math.random() * 2 - 1 + Math.random() * this.motionY,
                        Math.random() * 40 + 5,
                        Math.random() * 4 + 1,
                        this.color,
                        Math.random() * 2 * this.blinkInterval,
                    ),
                );
            }

            update(delta_t) {
                super.update(delta_t);

                for(let i = 0; i < delta_t; i++) {
                    if (Math.abs(this.motionX) + Math.abs(this.motionY) > 10) this.emitSpark();
                }
            }
        }

        class ExplodingSparkEmitter extends SparkEmitter {
            explode() {
                for (let i = 0; i < Math.random() * 20 + 10; i++) {
                    things.push(
                        new SparkEmitter(
                            this.x,
                            this.y,
                            Math.random() * 32 - 16,
                            Math.random() * 32 - 16 - 16,
                            Math.random() * 10 + 10,
                            this.color,
                            5,
                        ),
                    );
                }
            }

            update(delta_t) {
                super.update(delta_t);

                if (this.age >= this.maxAge) this.explode();
            }
        }

        function makeCanvas() {
            const canvas = document.createElement("canvas");
            canvas.style.position = "fixed";
            canvas.style.top = 0;
            canvas.style.left = 0;
            canvas.style.pointerEvents = "none";

            function resizeCanvas() {
                canvas.width = window.innerWidth;
                canvas.height = window.innerHeight;
            }

            document.body.appendChild(canvas);

            window.addEventListener("resize", resizeCanvas);
            resizeCanvas();

            return canvas;
        }

        function renderThings(canvas, context) {
            context.clearRect(0, 0, canvas.width, canvas.height);
            things.forEach((e) => e.render(context));
            requestAnimationFrame(() => renderThings(canvas, context));
        }

        let animation_age = 0;

        function updateThings(canvas, things, delta_t) {
            if (
                Math.random() < (0.09 * delta_t) / (animation_age / 200 + 1) ** 1.5 &&
                animation_age < 600
            ) {
                things.push(
                    new ExplodingSparkEmitter(
                        Math.random() * canvas.width,
                        canvas.height,
                        Math.random() * 8 - 4,
                        (Math.random() + 1) * canvas.height * -0.02,
                        Math.random() * 20 + 20,
                        getRandomFireworkColor(),
                        5,
                    ),
                );
            }

            animation_age += delta_t;

            things.forEach((e) => e.update(delta_t));
            return things.filter((e) => e.age < e.maxAge);
        }

        let things = [];

        const canvas = makeCanvas(),
            context = canvas.getContext("2d");

        requestAnimationFrame(() => renderThings(canvas, context));

        let last_update = new Date().getTime();

        setTimeout(
            setInterval(() => {
                const curr_time = new Date().getTime();
                const delta_t = (curr_time - last_update) / 16.67;
                last_update = curr_time;

                things = updateThings(canvas, things, delta_t);
            }, 1000 / 60),
            1000,
        );
    }
});
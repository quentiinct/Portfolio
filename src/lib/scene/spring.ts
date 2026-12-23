/** A damped spring: retargets mid-flight, so every movement can be interrupted. */
export class Spring {
  velocity = 0;
  target: number;

  constructor(
    public value: number,
    private readonly stiffness: number,
    private readonly damping: number,
  ) {
    this.target = value;
  }

  step(dt: number): number {
    const acceleration = (this.target - this.value) * this.stiffness - this.velocity * this.damping;
    this.velocity += acceleration * dt;
    this.value += this.velocity * dt;
    return this.value;
  }

  jump(value: number) {
    this.value = value;
    this.target = value;
    this.velocity = 0;
  }

  get settled(): boolean {
    return Math.abs(this.target - this.value) < 0.0005 && Math.abs(this.velocity) < 0.002;
  }
}

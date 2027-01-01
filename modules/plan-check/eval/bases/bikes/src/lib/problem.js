/** Something the person at the desk can put right. */
export class Problem extends Error {
  constructor(code, status = 422) {
    super(code);
    this.code = code;
    this.status = status;
  }
}

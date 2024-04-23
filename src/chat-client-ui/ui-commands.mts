// @author Luna Mei Baeyens
// @date 2024-02-22

/**
 * Clears the screen
 */
export function clearScreen() {
  process.stdout.write('\x1Bc');
}

/**
 * @param y y coördinate of line that has to be cleared
 */
export function clearLine(y: number) {
  printOnScreenCoördinate(0, y, ' '.repeat(process.stdout.columns));
}

/**
 * Hides the cursor
 */
export function hideCursor() {
  process.stdout.write(`\x1b[?25l`);
}

/**
 * Shows the cursor if it was hidden
 */
export function showCursor() {
  process.stdout.write(`\x1b[?25h`);
}
/**
 * Prints the message on a given x and y coördinate
 * @param x x coördinate of first character of the message
 * @param y y coördinate on which line the message will show
 * @param message
 */
export function printOnScreenCoördinate(x: number, y: number, message: string) {
  // process.stdout.write(`\x1b[${y};${x}H${''}`);
  // console.log(message);
  process.stdout.write(`\x1b[${y};${x}H${message}`);
}

/**
 * Returns the correct format of message so it prints in bold
 */
export function getBoldMessage(message: string): string {
  return `\x1b[1m` + message + `\x1b[0m`;
}

export function getItalicMessage(message: string): string {
  return '\x1b[3m' + message + '\x1b[0m';
}

/**
 * Places the cursor to the top left.
 */
export function setCursorTopLeft() {
  process.stdout.write('\x1b[H');
}

/**
 * Places the cursor to the top right.
 */
export function setCursorTopRight() {
  process.stdout.write(`\x1b[1;${process.stdout.columns}H`);
}

/**
 * Places the cursor to the bottom left.
 */
export function setCursorBottomLeft() {
  process.stdout.write(`\x1b[${process.stdout.rows};1H`);
}

/**
 * Places the cursor to the bottom right.
 */
export function setCursorBottomRight() {
  process.stdout.write(`\x1b[${process.stdout.rows};${process.stdout.columns}H`);
}

/**
 * Prints a border around text.
 * @param x The x-coördinate of the top-left corner of the box
 * @param y The y-coördinate of the top-left corner of the box
 * @param width How wide the box should be
 * @param height How tall the box should be
 */
export function printBorder(x: number, y: number, width: number, height: number, color: string = 'white') {
  const horizontalLine = '─'.repeat(width - 2); // Subtract 2 for the border characters at each end
  printOnScreenCoördinate(x, y, textInColor(`┌${horizontalLine}┐`, `${color}`));
  for (let i = 1; i < height - 1; i++) {
    printOnScreenCoördinate(x, y + i, textInColor(`│`, color));
    printOnScreenCoördinate(x + width, y + i, textInColor(`│`, color));
  }
  printOnScreenCoördinate(x, y + height - 1, textInColor(`└${horizontalLine}┘`, `${color}`));
}

/**
 * Sets the text itself in a specific color when printing out the message.
 * @param message string
 * @param color Available colors: black, red, green, yellow, blue, magenta, cyan, white
 */
export function textInColor(message: string, color: string): string {
  const chosenColor = textColors[color];
  if (chosenColor !== undefined) {
    return chosenColor + message + whiteText;
  } else return message;
}

/**
 * Sets the background of text in a specific color when printing out the message.
 * @param message string
 * @param color Available colors: black, red, green, yellow, blue, magenta, cyan, white, grey
 */
export function textWithBackgroundInColor(message: string, color: string): string {
  const chosenBackgroundColor = textBackgroundColors[color];
  if (chosenBackgroundColor !== undefined) {
    return chosenBackgroundColor + message + greyBackground;
  } else return message;
}

export const whiteText = `\x1b[37m`;
export const greyBackground = `\x1b[49m`;

const textColors: Record<string, string> = {
  black: `\x1b[30m`,
  red: `\x1b[31m`,
  green: `\x1b[32m`,
  yellow: `\x1b[33m`,
  blue: `\x1b[34m`,
  magenta: `\x1b[35m`,
  cyan: `\x1b[36m`,
  white: `\x1b[37m`,
  grey: '\x1b[90m',
};

const textBackgroundColors: Record<string, string> = {
  standard: `\x1b[49m`,
  black: `\x1b[40m`,
  red: `\x1b[41m`,
  green: `\x1b[42m`,
  yellow: `\x1b[43m`,
  blue: `\x1b[44m`,
  magenta: `\x1b[45m`,
  cyan: `\x1b[46m`,
  white: `\x1b[47m`,
  grey: `\x1b[100m`,
};

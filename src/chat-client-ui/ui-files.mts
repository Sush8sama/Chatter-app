// @author Luna Mei Baeyens
// @date 2024-03-06

import { WebSocket } from 'ws';
import { MessageResponse, View, ViewResponse } from '../help-functions/type-parsing/protocol-types.mjs';
import { sendData } from '../help-functions/type-parsing/data-parser.mjs';
import { createAsyncReadline, createList, type Option, type OptionList } from './ui-utils.mjs';
import { clearScreen, hideCursor, printOnScreenCoördinate, setCursorTopLeft, showCursor } from './ui-commands.mjs';
import { channels, handleOpenChannel } from './ui-channels.mjs';
import { requestFile, sendFile } from '../help-functions/file-sharing/file-sharing.mjs';
import { handleChannelOptions } from './ui-messages.mjs';
import { getUserOpenChannel } from '../chat-client/chat-client.mjs';

let currChannel: string | undefined = '';

/**
 * asks for the path of the file the user wants to send and sends it to the server
 */
export async function sendFileChannel(channel: string | undefined, ws: WebSocket) {
  showCursor();
  let isSucces = false;
  const rl = createAsyncReadline();
  let filePath = await rl.question('Please enter the path of the file or drag the file from your file explorer: \n');
  if (filePath === '' && channel !== undefined) {
    handleOpenChannel(channel, ws);
  } else if (channel !== undefined) {
    clearScreen();
    //check if apostrophies are still there from dragging the file into the window
    if (filePath.startsWith("'")) filePath = filePath.slice(1);
    if (filePath.endsWith("'")) filePath = filePath.slice(0, filePath.length - 1);
    console.log('\rYour file is being processed...\n');
    printOnScreenCoördinate(0, 0, '\rYour file is being processed...\n');
    isSucces = sendFile(channel, filePath, ws);
  }
  if (isSucces) {
    if (channel !== undefined) {
      handleOpenChannel(channel, ws);
    } else {
      channels(ws);
    }
  } else if (getUserOpenChannel() !== undefined) {
    if (channel !== undefined) {
      await displaySendError(channel, ws);
    }
  }
}

/**
 * displays error message if file or filepath is not correct
 */
export async function displaySendError(channel: string, ws: WebSocket) {
  hideCursor();
  setCursorTopLeft();
  console.log(`\rThe file you provided didn't meet the correct criteria.\n`);
  await createAsyncReadline().question('Press enter to go back to the channel\n');
  handleOpenChannel(channel, ws);
}

/**
 * asks server for all the files stored in the channel
 */
export function viewDownloadedFiles(channel: string | undefined, ws: WebSocket) {
  if (channel !== undefined) {
    const viewDownloads: View = View.parse({
      view: 'downloads',
      action: '',
      user: '',
      channel: channel,
    });
    sendData(JSON.stringify(viewDownloads), 'View', ws);
  }
}

/**
 * lets user select a certain file
 */
function viewAllDownloads(list: string[], channel: string, ws: WebSocket) {
  currChannel = channel;
  const message = 'This channel contains the following files:';
  const fileList = list.map((file) => {
    return JSON.parse(file) as [string, string];
  });
  const fileNames = fileList.map((file) => {
    return file[1];
  });
  const optionList: OptionList[] = [
    {
      label: ' Download ',
      action: (chosenItem: string) => {
        const fileTuple = fileList.find((file) => file[1] === chosenItem);
        if (fileTuple !== undefined) {
          handleDownload(fileTuple[0], 'download', ws);
        } else {
          printOnScreenCoördinate(0, 0, 'Could not find file');
        }
      },
    },
  ];
  const options: Option[] = [];
  let escape: Option;
  if (channel !== undefined) {
    escape = { label: ' Back to menu ', action: () => handleOpenChannel(channel, ws) };
  } else {
    escape = { label: ' Back to menu ', action: () => channels(ws) };
  }
  void createList(message, '', fileNames, optionList, options, escape, ws);
}

/**
 * gets list from server
 */
export async function displayDownloadMessage(response: ViewResponse, ws: WebSocket) {
  setCursorTopLeft();
  hideCursor();
  if (response.list.length === 0) {
    printOnScreenCoördinate(0, 0, '\rThere are no files in this channel that you can download.\n');
    await createAsyncReadline().question('Press enter to go back to the menu\n');
    handleOpenChannel(response.action, ws);
  } else {
    viewAllDownloads(response.list, response.action, ws);
  }
}

/**
 * displays succes message after downloading a file
 */
export async function displayDownloadCompleted(ws: WebSocket) {
  setCursorTopLeft();
  hideCursor();
  printOnScreenCoördinate(0, 0, `\rDownload succesfull, view map 'downloads' to view your file.\n`);
  await createAsyncReadline().question('Press enter to go back to the menu\n');
  if (currChannel !== undefined) {
    handleOpenChannel(currChannel, ws);
  } else {
    channels(ws);
  }
}

/**
 * sends the ID of the file the user wants to send to the server
 */
function handleDownload(chosenItem: string, action: string, ws: WebSocket): void {
  requestFile(chosenItem, ws);
}

/**
 * goes back to previous menu
 */
export function displaySendFile(response: MessageResponse, ws: WebSocket) {
  handleChannelOptions(response.channel, ws);
}

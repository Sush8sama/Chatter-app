// @author Luna Mei Baeyens, Joran Dams
// @date 2023-12-02

import { ChatServer } from '../../chat-server/chat-server.mjs';
import type { Query } from '../../database/queries.mjs';
import type { IWebSocket } from '../../protocol/ws-interface.mjs';
import { sendData } from '../type-parsing/data-parser.mjs';
import type { FriendInfo, FriendResponse, Notification } from '../type-parsing/protocol-types.mjs';

export async function addFriend(request: FriendInfo, db: Query, ws: IWebSocket, cs: ChatServer) {
  db.loadUsersAndChannels();
  let response: FriendResponse;
  const sender = db.getUser(request.sender);
  const receiver = db.getUser(request.receiver);
  if (receiver === undefined) {
    response = {
      goal: 'addFriend',
      message: `Failed to add user '${request.receiver}'. Reason: user does not exist.`,
      isSucces: false,
    };
    sendData(JSON.stringify(response), 'FriendResponse', ws);
  } else if (sender !== undefined) {
    if (sender.friends.indexOf(receiver.user) > -1) {
      response = {
        goal: 'addFriend',
        message: `Failed to send friend request to user '${request.receiver}'. Reason: you and ${receiver.user} already are friends.`,
        isSucces: false,
      };
    } else if (sender.friend_requests.indexOf(receiver.user) > -1) {
      response = {
        goal: 'addFriend',
        message: `Failed to send friend request to user '${request.receiver}'. Reason: ${receiver.user} already sent you a friend request, accept their request instead.`,
        isSucces: false,
      };
    } else if (receiver.friend_requests.indexOf(sender.user) > -1) {
      response = {
        goal: 'addFriend',
        message: `Failed to send friend request to user '${request.receiver}'. Reason: already sent a friend request.`,
        isSucces: false,
      };
    } else if (receiver.user === sender.user) {
      response = {
        goal: 'addFriend',
        message: `You can't send a friend request to yourself.`,
        isSucces: false,
      };
    } else {
      receiver.friend_requests.push(sender.user);
      db.updateUser(receiver);
      await db.saveUsersAndChannels();
      response = {
        goal: 'addFriend',
        message: `Succesfully sent friend request to '${request.receiver}'.`,
        isSucces: true,
      };
      sendToFriend(request, db, cs);
    }
    sendData(JSON.stringify(response), 'FriendResponse', ws);
  }
}

export async function acceptFriend(request: FriendInfo, db: Query, ws: IWebSocket, cs: ChatServer) {
  db.loadUsersAndChannels();
  let response: FriendResponse;
  const sender = db.getUser(request.sender);
  const receiver = db.getUser(request.receiver);
  if (receiver === undefined) {
    response = {
      goal: 'acceptFriend',
      message: `Failed to accept friend request from user '${request.receiver}'. Reason: user does not exist.`,
      isSucces: false,
    };
  } else if (sender !== undefined) {
    if (sender.friend_requests.indexOf(receiver.user) === -1) {
      response = {
        goal: 'acceptFriend',
        message: `Failed to accept friend request from user '${request.receiver}'. Reason: ${receiver.user} did not send you a friend request, send a friend request instead.`,
        isSucces: false,
      };
    } else {
      sender.friends.push(receiver.user);
      receiver.friends.push(sender.user);
      sender.friend_requests.splice(sender.friend_requests.indexOf(receiver.user, 0), 1);
      db.updateUser(receiver);
      db.updateUser(sender);
      await db.saveUsersAndChannels();
      response = {
        goal: 'acceptFriend',
        message: `You and '${request.receiver}' are now friends.`,
        isSucces: true,
      };
      sendToFriend(request, db, cs);
      sendData(JSON.stringify(response), 'FriendResponse', ws);
    }
  }
}

export async function removeFriend(request: FriendInfo, db: Query, ws: IWebSocket, cs: ChatServer) {
  db.loadUsersAndChannels();
  let response: FriendResponse;
  const sender = db.getUser(request.sender);
  const receiver = db.getUser(request.receiver);
  if (receiver === undefined) {
    response = {
      goal: 'removeFriend',
      message: `Failed to remove friend '${request.receiver}'. Reason: user does not exist.`,
      isSucces: false,
    };
  } else if (sender !== undefined) {
    if (receiver.friends.indexOf(sender.user) === -1) {
      response = {
        goal: 'removeFriend',
        message: `Failed to remove friend '${request.receiver}'. Reason: You and ${receiver.user} are not friends.`,
        isSucces: false,
      };
    } else {
      sender.friends.splice(sender.friends.indexOf(receiver.user, 0), 1);
      receiver.friends.splice(receiver.friends.indexOf(sender.user, 0), 1);
      db.updateUser(receiver);
      db.updateUser(sender);
      await db.saveUsersAndChannels();
      response = {
        goal: 'removeFriend',
        message: `${request.receiver}`,
        isSucces: true,
      };
      sendToFriend(request, db, cs);
    }
    sendData(JSON.stringify(response), 'FriendResponse', ws);
  }
}

export async function removeRequest(request: FriendInfo, db: Query, ws: IWebSocket) {
  //load in sender and receiver from database
  db.loadUsersAndChannels();
  let response: FriendResponse;
  const sender = db.getUser(request.sender);
  const receiver = db.getUser(request.receiver);

  //check if receiver exists
  if (receiver === undefined) {
    response = {
      goal: 'removeFriendRequest',
      message: `Failed to remove friend request from user '${request.receiver}'. Reason: user does not exist.`,
      isSucces: false,
    };

    //check if their is a friend request
  } else if (sender !== undefined) {
    if (sender.friend_requests.indexOf(receiver.user) === -1) {
      response = {
        goal: 'removeFriendRequest',
        message: `Failed to remove friend request from user '${request.receiver}'. Reason: ${receiver.user} did not send you a friend request, send a friend request instead.`,
        isSucces: false,
      };
    } else {
      //remove friend request and update database
      sender.friend_requests.splice(sender.friend_requests.indexOf(receiver.user, 0), 1);
      db.updateUser(sender);
      await db.saveUsersAndChannels();
      response = {
        goal: 'removeFriendRequest',
        message: `Succesfully removed the friend request from '${request.receiver}'.`,
        isSucces: true,
      };
    }
    sendData(JSON.stringify(response), 'FriendResponse', ws);
  }
}

function sendToFriend(request: FriendInfo, db: Query, chatServer: ChatServer) {
  db.loadUsersAndChannels();
  // let response: FriendResponse;
  // if (request.action === 'add') {
  //   const message = `'${request.sender}' sent you a friend request.`;
  //   response = {
  //     goal: 'add',
  //     message: message,
  //     isSucces: true,
  //   };
  // } else if (request.action === 'accept') {
  //   const message = `'${request.sender}' accepted your friend request.`;
  //   response = {
  //     goal: 'accept',
  //     message: message,
  //     isSucces: true,
  //   };
  // } else if (request.action === 'remove') {
  //   response = {
  //     goal: 'remove',
  //     message: '',
  //     isSucces: true,
  //   };
  // } else {
  //   response = {
  //     goal: '',
  //     message: '',
  //     isSucces: false,
  //   };
  // }
  const response: Notification = {
    channel: '',
    user: request.sender,
    type: 'friend',
    action: request.action,
  };
  const client_ws = chatServer.getUserById(request.receiver);
  if (client_ws !== undefined) {
    sendData(JSON.stringify(response), 'Notification', client_ws);
  }
}

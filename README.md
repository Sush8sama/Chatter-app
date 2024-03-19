# CHATTER-APP 07

This chat app was created for the course 'P&O 5'.

It was developed by: Luna Mei Baeyens,
Joran Dams,
Lars Jacobs,
Wouter Lambrecht,
Abtin Mojarad,
Kobe Raspoet,
Yusuf Taskiran and
Hanzhe Wang

The app is developed in Typescipt and is terminal based.

This README gives you a quick guide on how to use our app, hope you enjoy!!

Here is a quick list to get to the features you want:

- [Getting started](#getting-started)
- [Logging in](#logging-in)
- [Channels](#channels)
- [Channel features](#channel-features)
- [Friends](#friends)

## Getting started

To get the app working, you will need to start a server and at least one client.

### Start the server in a terminal

```shell
npm run server
```

### Start a client in another terminal (you can start multiple clients)

```shell
npm run client
```

if you are running the server on the same device.

or

```shell
npm run client remote
```

if you are working with a remote server.

### User input

After you started up a client, you can user the arrow keys to select your options. This way of manouvering trough the screens will be the same across the whole app (with ofcourse some typing as well, it's a chatt app after all).

## Logging in

To log in on your client, you need to have an account. No need to be sad if you don't have one though. By using the register function you can easily make one.

### Register

If you want to register, you will need to accept us storing your data in a database. (Don't worry, we'll be good and your password will be safely hashed before it is stored).

Depending on the server configuration, you might need to validate your email by typing a code you'll recieve in your inbox.

The nickname you choose will be the one displayed when you send a message in a channel.

### Log in

Just type your email and password. You know how this works!

## Channels

In this chatt app, you'll send messages trough channels. In this section, we will guide you trough the channel hub.

### Channel hub

When opening the channel hub, you will get a list of channels to open. If this is your first time opening the channel hub, this list will be empty ofcouse and you'll need te create a channel firt.

### Create

When creating a channels, you will need to come up with a channel name below 20 characters. Then the app will ask you if you want to encrypt the channel or not. If anwser yess, all the messages in the database will be encrypted. If you anwser no, the messages will be stored as themself.

### Open or leave

If you have at least one channel, you will see it in the channel hub with two options next to it: open and leave. Open will open the channel (duh!!) and leave will remove the channel from your channels list.

If you have a lot of channels, you can start typing the channel name, and the hub will filter your channels according to your input.

### Join

If you want to join a channel created by someone else, you can use the join feature. If there's a lot of channels, you can type the channel name to thin the list of channels and find the one you want to join.

### Invites

When you use the invite button, you will get a screen that show you all the pending invites (see later how to send invites) you have, you can choose to accept them and join the channel that way, or remove them to remove the invite from the list.

## Channel features

## Friends

## List of Commands

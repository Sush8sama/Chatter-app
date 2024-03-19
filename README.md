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

## Table of contentes

1. [Setting up] (#settingup)

<settingup="settingup"></a>
###Setting up

### Start the server in a terminal

```shell
npm run server
```

### Start a client in another terminal (you can start multiple clients)

```shell
npm run client
```

or

```shell
npm run client remote
```

if you want to connect to our remote server.

### Register/Log in

After starting a client, you should see a messege asking if you want to register or login. Type register if you want to register and login if you already have an account.

If you want register a new account you'll need to accept our usage and storage of your data (we'll be good, I promise).

You need to choose an email, nickame and a password to finish your account.

### Main

When you're logged in, you arrive in main. Here you can type _help_ to see all available commands. If you are heaving trouble with a specific command, type <command> help. (e.g. create_channel help)

### Creating and joining channels

To be able to chat, you need to create a channel to do it in.

```shell
> create_channel <channelname>
```

When you create a channel, you can open it.

```shell
> open_channel <channelname>
```

You can now start chatting with yourself in your newly made channel, but to start chatting with other persons, we'll need to add another user to the channel.\
\
If your logged in with a different user (it's easier to do this in a different terminal), you can join the already existing channel.

```shell
> join <channelname>
```

To see which channels you have joined you can type the command. _view_channels_\.

```shell
> view_channels
```

After opening the channel you joined, you can see messeged that were send before you opend the channel.\
\
If you're tired of the channel you are currently in you're also able to close the channel ofcourse.

```shell
> close_channel
```

If you'll get a message in a channel you're in but don't have open, you will get a message to let you know you have a new message in that channel.

### Lookup and file-sending

#### Lookup

If you want to see what messages were send at a specific time, you can can use _lookup_.

```shell
> lookup <hh:mm> (for messages today)
> lookup <hh:mm> <dd-mm-jj> (for specific date)
```

You can also add seconds to your command if you need to be very specific.

#### Send-file

If you want to send a text file to the other users in the channel, you can use _send_file_.

```shell
> send_file <filepath>
```

A message will be sent in the channel that a file is shared and the file will be given a number ref. To download the file, you can use _download_file_.

```shell
> download_file <file number ref>
```

After downloading you can find the file in the map downloads.

### Adding friends

This chatapp also allows you to (finally) have friends. To do this you'll need to send a friend request to another user.

```shell
> add_friend <email>
```

This user will get a message to let them know they have a new friend request. You can look at all your friend requests by typing _view_requests_.

```shell
> view_requests
```

To initialize the friendship, you'll need to accept the friend request.

```shell
> accept_friend <email of the sender of the request>
```

If you get in a fight with someone, you're also able to end your friendship.

```shell
> accept_friend <email>
```

### Extra friendship features

#### Invites

Now that you have a friend, you're able to use some extra commands.\
\
If you're in a channel that your friend is not in, you can invite your friend to the channel (you need to have the channel open to do this).

```shell
> invite <email of a friend>
```

Once again, you'll get a message to let you know you have a new invite. Very similar to friends requests, you can see your invites with _view_invites_ and accept an invite with _accept_invite_.

```shell
> view_invites
```

```shell
> accept_invite <email of the sender of the request>
```

#### Private messages

When you're friends with someone and you're both in the same channel, you can send private_messages. These messages will be hidden to everyone accept you and your friend. The perfect way to gossip about other people.

```shell
> send_private <email of a friend> <message>
```

These messages will stay hidden for other people if they get reloaded when someone different joins and opens the channel.

### Logout

If you're done playing with the app, you can logout by using the logout command in the client terminal.

```shell
> logout
```

You can also use 'Ctrl+C' and other broadly used kill-features.
\
To terminate the server you can use the same kill-features to gracefully shut down the server.

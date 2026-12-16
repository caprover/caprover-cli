#!/usr/bin/env node

// tslint:disable-next-line: no-var-requires
const packagejson = require('../../package.json')
import updateNotifier = require('update-notifier')

const versionOfNode = Number(process.version.split('.')[0])

if (versionOfNode < 8) {
    console.log(
        'Unsupported version of node. You need to update your local NodeJS version.'
    )
    process.exit(1)
}

updateNotifier({ pkg: packagejson }).notify({ isGlobal: true })

import StdOutUtil from '../utils/StdOutUtil'
import { program } from 'commander'

// Command actions
import Command from './Command'
import Login from './login'
import List from './list'
import Logout from './logout'
import Deploy from './deploy'
import ServerSetup from './serversetup'
import Api from './api'
import connect from '../connect'

console.log('')
console.log('')

// Setup
program.version(packagejson.version).description(packagejson.description)

// Commands
const commands: Command[] = [
    new ServerSetup(program),
    new Login(program),
    new List(program),
    new Logout(program),
    new Deploy(program),
    new Api(program)
]
commands.forEach((c) => c.build())

program
    .command('connect <name>')
    .description('Verify a saved profile and sign in again if needed')
    .action((name: string) =>
        connect(name).catch((error) =>
            StdOutUtil.printError(error.message, true)
        )
    )

// Error on unknown commands
program.on('command:*', () => {
    const wrongCommands = program.args.join(' ')
    StdOutUtil.printError(
        `Invalid command: ${wrongCommands}\nSee --help for a list of available commands.\n`,
        true
    )
})

program.parse(process.argv)

if (!process.argv.slice(2).length) {
    program.outputHelp()
}

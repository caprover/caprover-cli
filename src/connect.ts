import inquirerModule = require('inquirer')
import CliApiManager from './api/CliApiManager'
import CliHelper from './utils/CliHelper'
import ErrorFactory from './utils/ErrorFactory'
import StorageHelper from './utils/StorageHelper'

async function secret(message: string): Promise<string> {
    if (!process.stdin.isTTY) {
        throw new Error(
            'Run caprover connect in an interactive terminal to sign in.'
        )
    }
    const answer = await inquirerModule.default.prompt([
        {
            type: 'password',
            name: 'secret',
            message,
            validate: (v: string) => !!v
        }
    ])
    return answer.secret
}

export default async function connect(name: string) {
    const saved = StorageHelper.get().findMachine(name)
    if (!saved) {
        throw new Error('Unknown profile. Run caprover login first.')
    }
    console.log(`Checking ${name} at ${saved.baseUrl}`)
    const machine = await CliHelper.get().ensureAuthentication(
        undefined,
        undefined,
        name
    )
    if (!machine.authToken) {
        const api = CliApiManager.get(machine)
        const password = await secret('CapRover password')
        try {
            await api.getAuthToken(password)
        } catch (e) {
            if (e.captainStatus !== ErrorFactory.STATUS_ERROR_OTP_REQUIRED) {
                throw e
            }
            await api.getAuthToken(password, await secret('One-time code'))
        }
        await api.getAllApps()
    }
    console.log(
        'Connected. Authenticated access to the application list verified.'
    )
}

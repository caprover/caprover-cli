import Constants from '../utils/Constants'
import StorageHelper from '../utils/StorageHelper'
import { IMachine } from '../models/storage/StoredObjects'
import ApiManager from './ApiManager'

export default class CliApiManager {
    static get(capMachine: IMachine) {
        // The token saver belongs to this specific profile, even on a shared URL.
        const api = new ApiManager(
            capMachine.baseUrl + Constants.BASE_API_PATH,
            capMachine.appToken,
            async (token) => {
                capMachine.authToken = token
                if (capMachine.name) {
                    StorageHelper.get().saveMachine(capMachine)
                }
            }
        )
        api.setAuthToken(capMachine.authToken)
        return api
    }
}

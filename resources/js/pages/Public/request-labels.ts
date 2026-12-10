export type Service = 'it' | 'finding' | 'vehicle' | 'feedback';

export function reference(service: Service, id: number) {
    return ({it:'IT', finding:'TM', vehicle:'KV', feedback:'FB'})[service] + '-' + id;
}

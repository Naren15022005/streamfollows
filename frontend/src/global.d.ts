declare module "rxjs" {
  export interface Observable<T> {
    subscribe(observer?: Partial<Observer<T>>): Subscription;
    subscribe(next?: (value: T) => void, error?: (error: any) => void, complete?: () => void): Subscription;
    pipe(...operations: any[]): Observable<any>;
    forEach(next: (value: T) => void): Promise<void>;
  }
  
  export interface Subscription {
    unsubscribe(): void;
    closed: boolean;
  }
  
  export interface Observer<T> {
    next?: (value: T) => void;
    error?: (err: any) => void;
    complete?: () => void;
  }
  
  export class Subject<T> extends Observable<T> {
    next(value: T): void;
    error(err: any): void;
    complete(): void;
    asObservable(): Observable<T>;
  }
  
  export class BehaviorSubject<T> extends Subject<T> {
    constructor(value: T);
    getValue(): T;
    value: T;
    asObservable(): Observable<T>;
  }
  
  export function tap<T>(next: (value: T) => void): (source: Observable<T>) => Observable<T>;
  export function tap<T>(observer: Partial<Observer<T>>): (source: Observable<T>) => Observable<T>;
  export function of<T>(...values: T[]): Observable<T>;
  export function from<T>(input: Iterable<T> | ArrayLike<T>): Observable<T>;
  export function throwError<T>(error: any): Observable<T>;
  export function pipe<T>(...operations: any[]): any;
  export function map<T, R>(project: (value: T, index: number) => R): any;
  export function filter<T>(predicate: (value: T, index: number) => boolean): any;
  export function mergeMap<T, R>(project: (value: T, index: number) => Observable<R>): any;
  export function switchMap<T, R>(project: (value: T, index: number) => Observable<R>): any;
  export function catchError<T>(selector: (err: any, caught: Observable<T>) => Observable<T>): any;
  export function finalize<T>(callback: () => void): any;
  export function debounceTime<T>(dueTime: number): any;
  export function distinctUntilChanged<T>(): any;
  export function take<T>(count: number): any;
  export function delay<T>(dueTime: number): any;
  export function retry<T>(count: number): any;
  export function timeout<T>(dueTime: number): any;
  export function concatMap<T, R>(project: (value: T, index: number) => Observable<R>): any;
  export function exhaustMap<T, R>(project: (value: T, index: number) => Observable<R>): any;
  export function interval(dueTime: number): Observable<number>;
  export function timer(dueTime: number): Observable<number>;
  export const NEVER: Observable<never>;
  export const EMPTY: Observable<never>;
}

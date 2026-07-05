class RedisMock {
  public status = 'ready';
  
  on(event: string, callback: any) {
    if (event === 'ready' || event === 'connect') {
      setTimeout(callback, 0);
    }
  }

  ping() {
    return Promise.resolve('PONG');
  }

  disconnect() {}
  quit() { return Promise.resolve('OK'); }

  set() { return Promise.resolve('OK'); }
  get() { return Promise.resolve(null); }
}

export default RedisMock;

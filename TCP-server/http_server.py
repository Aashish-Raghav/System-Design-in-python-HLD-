import socket

server = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
server.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
server.bind(("localhost", 8080))
server.listen()


conn, addr = server.accept()
data = conn.recv(1024)

print(f"Recieved data : {data.decode()}")
conn.send(b"HTTP/1.1 200 OK\r\n\r\n HELLO")
conn.close()
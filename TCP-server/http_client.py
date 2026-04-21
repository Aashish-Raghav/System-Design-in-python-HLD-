import socket

client = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
client.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)

client.connect(("localhost", 8080))
request = "GET / HTTP\1.1\r\nHOST: localhost\r\nNAME: HELLO_WORLD\r\n\r\n"
client.sendall(request.encode("utf-8"))

response = client.recv(4096)
print(response.decode("utf-8"))
client.close()
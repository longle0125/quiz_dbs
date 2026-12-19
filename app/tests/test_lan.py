"""Offline tests. Do not change network adapters or announce a real service."""
from contextlib import redirect_stdout
import io
from pathlib import Path
import sys
import unittest
from unittest.mock import Mock, patch

sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import lan


class WifiTests(unittest.TestCase):
    def test_private_wifi_only(self):
        iface=lan.private_interface('192.168.1.52/24')
        with patch.object(lan.Server,'__init__',return_value=None) as init:
            server=lan.WifiServer(iface,2013)
            init.assert_called_once_with(('192.168.1.52',2013),lan.WifiHandler)
            self.assertTrue(server.verify_request(None,('192.168.1.45',51001)))
            self.assertFalse(server.verify_request(None,('192.168.2.45',51001)))
        for bad in ['0.0.0.0/0','203.0.113.1/24','192.168.1.52/8','127.0.0.1/8',
                    '192.168.1.255/24','169.254.1.1/16','192.168.1.52']:
            with self.assertRaises(ValueError):
                lan.private_interface(bad)

    def test_host_validation_and_remote_stop(self):
        request=Mock()
        request.server.iface=lan.private_interface('10.0.7.8/24')
        request.server.server_port=2013
        for hosts,valid in [(['zstudy.local:2013'],True),(['Zstudy.local:2013'],True),
                            (['10.0.7.8:2013'],True),(['10.0.7.8:80'],False),
                            (['zstudy.local:2013','other:2013'],False),([],False),
                            (['localhost:2013'],False),(['unrelated.example:2013'],False)]:
            request.headers.get_all.return_value=hosts
            self.assertEqual(lan.WifiHandler.valid(request),valid)
        request.path='/api/stop'
        lan.WifiHandler.do_POST(request)
        request.send_error.assert_called_once_with(403)

    def test_wifi_disconnect_reconnect_and_dhcp_renewal(self):
        interfaces=['192.168.1.52/24','10.1.0.2/24','10.1.0.3/24']
        servers=[]
        publishers=[]
        def bind(iface,port):
            server=Mock(iface=iface)
            servers.append(server)
            return server
        def publish(iface,port):
            publisher=Mock()
            publishers.append(publisher)
            return publisher
        stop=Mock()
        stop.wait.side_effect=[False]*11+[True]
        with patch.object(lan,'WifiServer',side_effect=bind), \
             patch.object(lan,'announce',side_effect=publish) as announce, \
             patch.object(lan,'addresses',side_effect=['A','A','offline','B','C','C']), \
             patch.object(lan,'wifi_address',side_effect=[interfaces[0],ValueError(),*interfaces[1:]]), \
             patch.object(lan.threading,'Thread'),redirect_stdout(io.StringIO()):
            lan.serve(2013,stop)
        self.assertEqual([str(s.iface) for s in servers],interfaces)
        self.assertEqual([str(call.args[0]) for call in announce.call_args_list],interfaces)
        for server in servers:
            server.shutdown.assert_called_once()
            server.server_close.assert_called_once()
        for publisher in publishers:
            publisher.unregister_all_services.assert_called_once()
            publisher.close.assert_called_once()
